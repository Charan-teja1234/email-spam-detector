import { NextRequest, NextResponse } from "next/server";

const OLLAMA_BASE_URL = process.env.OLLAMA_URL || "http://localhost:11434";

// ─── Rule-based pre-classifier ────────────────────────────────────────────────
// Analyzes the ACTUAL email content with deterministic regex rules.
// This handles obvious cases before the LLM even runs.
interface RuleResult {
    spamScore: number;       // 0–100
    legitScore: number;      // 0–100
    signals: string[];       // human-readable spam signals found
    legitimateSignals: string[];
}

function ruleBasedAnalyze(sender: string, subject: string, body: string): RuleResult {
    const signals: string[] = [];
    const legitimateSignals: string[] = [];
    let spamScore = 0;
    let legitScore = 0;

    const senderLower = sender.toLowerCase();
    const subjectLower = subject.toLowerCase();
    const bodyLower = body.toLowerCase();
    const allText = `${senderLower} ${subjectLower} ${bodyLower}`;

    // ── SPAM signals ──────────────────────────────────────────────────────────

    // 1. Suspicious sender TLDs almost exclusively used by spammers
    const spamTLDs = [".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top",
        ".click", ".loan", ".work", ".win", ".bid", ".racing"];
    for (const tld of spamTLDs) {
        if (senderLower.includes(tld)) {
            spamScore += 40;
            signals.push(`Suspicious sender domain (${tld})`);
            break;
        }
    }

    // 2. Lottery / prize fraud
    if (/(you (have |'?ve )?(won|win|been selected as (grand |lucky )?winner))|(lottery (winner|prize|winnings))|(claim (your )?(prize|reward|winnings))|(grand prize winner)|(unclaimed (prize|funds))|(sweepstakes winner)/i.test(allText)) {
        spamScore += 45;
        signals.push("Lottery or prize claim");
    }

    // 3. Advance-fee fraud patterns
    if (/(western union)|(moneygram)|(advance.{0,5}fee)|(wire transfer.{0,30}fee)|(processing fee.{0,30}(claim|receive|collect|prize))/i.test(allText)) {
        spamScore += 45;
        signals.push("Advance-fee fraud pattern");
    }

    // 4. Inheritance / beneficiary fraud
    if (/(next of kin)|(deceased (client|customer|relative))|(secret beneficiary)|(million.{0,10}(usd|dollars).{0,40}transfer)|(nigerian prince)|(unclaimed inheritance)/i.test(allText)) {
        spamScore += 50;
        signals.push("Inheritance or beneficiary fraud");
    }

    // 5. Bank/credential phishing — specific requesting patterns
    if (/(send (us|me) (your )?(bank|account|credit card|password|pin))|(provide (your )?(bank account number|credit card|ssn|social security))|(confirm (your )?(banking|account) details)|(verify (account|identity) immediately)/i.test(allText)) {
        spamScore += 40;
        signals.push("Request for sensitive financial/credential information");
    }

    // 6. Account suspended phishing
    if (/(your account (has been |will be )?(suspended|terminated|locked|disabled|blocked|deactivated))|(reactivate (your )?account)|(account will expire)/i.test(allText)) {
        spamScore += 30;
        signals.push("Account suspension threat");
    }

    // 7. Urgency + money + action (must have all three)
    const hasUrgency = /(act now|act immediately|within 24 hours|respond immediately|expires? (in|today)|reply urgently)/i.test(allText);
    const hasMoney = /(\$[\d,]{4,}|[\d,]+ (usd|dollars|euros|pounds)|free money|cash prize|cash reward)/i.test(allText);
    const hasAction = /(click here|send (your|us)|provide (your)|reply with|call us now)/i.test(allText);
    if (hasUrgency && hasMoney && hasAction) {
        spamScore += 35;
        signals.push("Urgency + money + action combination");
    }

    // 8. Blackmail
    if (/(i have (access to|hacked|your password|your contacts)|pay (me|us|bitcoin|btc))/i.test(allText)) {
        spamScore += 55;
        signals.push("Blackmail or extortion");
    }

    // ── LEGITIMATE signals ────────────────────────────────────────────────────

    // Known major email domains in sender
    if (/@(gmail|yahoo|hotmail|outlook|icloud|protonmail|company|corp|ltd|inc|co|edu|gov|org|microsoft|google|amazon|apple|paypal|stripe|shopify)\.(com|org|net|edu|gov|co\.uk|in|au)/i.test(senderLower)) {
        legitScore += 30;
        legitimateSignals.push("Sender from recognized email domain");
    }

    // Work/professional patterns
    if (/(meeting (reminder|invite|scheduled|agenda))|(conference call)|(quarterly (review|report|meeting))|(team (meeting|sync|standup))|(project update)|(invoice #[\d])|(your order (has shipped|is confirmed|has been placed))/i.test(allText)) {
        legitScore += 35;
        legitimateSignals.push("Professional/transactional content");
    }

    // Transactional patterns
    if (/(your (subscription|order|shipment|delivery|account|receipt|statement))|(payment (received|confirmed|processed))|(thank you for (your (purchase|order|subscription)))|(shipping confirmation)/i.test(allText)) {
        legitScore += 30;
        legitimateSignals.push("Legitimate transactional email");
    }

    // Password reset (NOT spam even though it mentions passwords)
    if (/(password reset|reset (your )?password|change (your )?password|forgot (your )?password)/i.test(allText)) {
        legitScore += 25;
        legitimateSignals.push("Password reset notification");
    }

    // Clamp scores
    spamScore = Math.min(100, Math.max(0, spamScore));
    legitScore = Math.min(100, Math.max(0, legitScore));

    return { spamScore, legitScore, signals, legitimateSignals };
}

// ─── Robust JSON extractor ────────────────────────────────────────────────────
function extractJson(raw: string): Record<string, unknown> | null {
    if (!raw?.trim()) return null;
    const attempts = [raw.trim()];
    const fence = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (fence) attempts.push(fence[1].trim());
    const brace = raw.match(/\{[\s\S]*\}/);
    if (brace) attempts.push(brace[0].trim());
    for (const c of attempts) {
        try {
            const p = JSON.parse(c);
            if (p && typeof p === "object" && !Array.isArray(p)) return p as Record<string, unknown>;
        } catch { /* try next */ }
    }
    return null;
}

// ─── Normalise LLM output ─────────────────────────────────────────────────────
function normaliseLlm(parsed: Record<string, unknown>): {
    verdict: string; confidence: number; riskLevel: string;
    reasons: string[]; spamIndicators: string[]; summary: string;
} {
    const rawVerdict = String(parsed.verdict ?? "").toUpperCase().trim();
    const verdict = rawVerdict === "SPAM" ? "SPAM" : "NOT SPAM";

    const confidence = Math.min(100, Math.max(0,
        Number(parsed.confidence ?? parsed.score ?? 50)
    ));

    const riskRaw = String(parsed.riskLevel ?? parsed.risk_level ?? parsed.risk ?? "").toUpperCase();
    const riskLevel = ["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(riskRaw) ? riskRaw : "LOW";

    const reasons: string[] = Array.isArray(parsed.reasons)
        ? (parsed.reasons as unknown[]).map(String).filter(Boolean)
        : ["Analysis complete"];

    const spamIndicators: string[] = Array.isArray(parsed.spamIndicators)
        ? (parsed.spamIndicators as unknown[]).map(String)
        : Array.isArray(parsed.spam_indicators)
            ? (parsed.spam_indicators as unknown[]).map(String)
            : [];

    const summary = String(parsed.summary ?? parsed.analysis ?? "Analysis completed.");

    return { verdict, confidence, riskLevel, reasons, spamIndicators, summary };
}

// ─── Merge rule result + LLM result → final verdict ──────────────────────────
function mergeResults(
    rules: RuleResult,
    llm: ReturnType<typeof normaliseLlm>,
    sender: string, subject: string, body: string
): Record<string, unknown> {

    const { spamScore, legitScore, signals, legitimateSignals } = rules;

    // ── Case 1: Rules are VERY confident it's SPAM (score ≥ 70) ───────────────
    // Ignore the LLM either way — rules found hard spam signals
    if (spamScore >= 70) {
        return {
            verdict: "SPAM",
            confidence: Math.max(spamScore, 80),
            riskLevel: spamScore >= 90 ? "CRITICAL" : spamScore >= 80 ? "HIGH" : "MEDIUM",
            reasons: signals.length > 0
                ? signals.map(s => `Detected: ${s}`)
                : ["Multiple spam signals detected in email content"],
            spamIndicators: signals,
            summary: `This email contains ${signals.length} classical spam indicator(s): ${signals.join(", ")}.`,
            _source: "rules",
        };
    }

    // ── Case 2: Rules confirm clear LEGITIMATE email (high legit, no spam) ────
    if (legitScore >= 50 && spamScore < 20) {
        // If LLM also says NOT SPAM, return its enriched analysis
        if (llm.verdict === "NOT SPAM") {
            return {
                ...llm,
                reasons: llm.reasons.length > 1 ? llm.reasons : legitimateSignals.map(s => s),
                _source: "llm+rules",
            };
        }
        // LLM falsely says SPAM but rules strongly say legit → trust rules
        return {
            verdict: "NOT SPAM",
            confidence: Math.max(llm.confidence, 80),
            riskLevel: "LOW",
            reasons: [
                ...legitimateSignals,
                "Email matches patterns of legitimate transactional or professional email",
            ],
            spamIndicators: [],
            summary: "This appears to be a legitimate email based on content analysis.",
            _source: "rules-override",
            _corrected: true,
        };
    }

    // ── Case 3: Rules found some spam signals (20–69) + LLM also says SPAM ───
    if (spamScore >= 20 && llm.verdict === "SPAM") {
        return {
            ...llm,
            confidence: Math.max(llm.confidence, spamScore),
            spamIndicators: [...new Set([...llm.spamIndicators, ...signals])],
            _source: "llm+rules",
        };
    }

    // ── Case 4: Ambiguous — trust the LLM verdict as-is ──────────────────────
    return {
        ...llm,
        _source: "llm",
    };
}

// ─── System prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are an email spam classifier. Your only job is to decide: is this email SPAM or NOT SPAM?

SPAM means: a deceptive, fraudulent, or unsolicited bulk email — phishing, lottery scams, fake prizes, advance-fee fraud, malware links.

NOT SPAM means: any genuine email — work emails, receipts, newsletters, notifications, bank alerts, promotions from real companies, password resets, personal messages.

IMPORTANT: Legitimate companies (banks, shops, services) routinely send emails about accounts, passwords, payments, and promotions. These are NOT spam unless they are clearly deceptive or fraudulent.

Output ONLY valid JSON. No explanation, no markdown.`;

function buildUserMessage(sender: string, subject: string, body: string): string {
    return `Classify this email. Output ONLY the JSON object below, no other text.

From: ${sender || "Unknown"}
Subject: ${subject || "(no subject)"}
Body:
${(body || "(no body)").slice(0, 2000)}

JSON:
{
  "verdict": "SPAM" or "NOT SPAM",
  "confidence": <0-100>,
  "riskLevel": "LOW" or "MEDIUM" or "HIGH" or "CRITICAL",
  "reasons": ["reason1", "reason2", "reason3"],
  "spamIndicators": ["indicator1"] or [],
  "summary": "One sentence explanation."
}`;
}

// ─── Main handler ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
    try {
        const { subject, body, sender, model } = await req.json();

        if (!body && !subject) {
            return NextResponse.json({ error: "Email content is required" }, { status: 400 });
        }

        const selectedModel = model || process.env.OLLAMA_MODEL || "llama3.2";

        // Step 1: Rule-based analysis (fast, deterministic)
        const rules = ruleBasedAnalyze(sender || "", subject || "", body || "");
        console.log(`[rules] spamScore=${rules.spamScore} legitScore=${rules.legitScore} signals=`, rules.signals);

        // Step 2: LLM analysis via /api/chat
        let llmResult: ReturnType<typeof normaliseLlm> | null = null;
        let parseError = false;

        try {
            const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: selectedModel,
                    stream: false,
                    format: "json",
                    options: {
                        temperature: 0.0,   // fully deterministic
                        num_predict: 400,
                        top_p: 0.9,
                    },
                    messages: [
                        { role: "system", content: SYSTEM_PROMPT },
                        { role: "user", content: buildUserMessage(sender, subject, body) },
                    ],
                }),
            });

            if (response.ok) {
                const data = await response.json();
                const rawText: string = data?.message?.content || data?.response || "";
                console.log("[llm] raw:", rawText.slice(0, 300));
                const parsed = extractJson(rawText);
                if (parsed) {
                    llmResult = normaliseLlm(parsed);
                } else {
                    parseError = true;
                }
            } else if (response.status === 404 || response.status === 400) {
                // Fallback to /api/generate for older Ollama
                const genRes = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        model: selectedModel,
                        prompt: `${SYSTEM_PROMPT}\n\n${buildUserMessage(sender, subject, body)}`,
                        stream: false,
                        format: "json",
                        options: { temperature: 0.0, num_predict: 400 },
                    }),
                });
                if (genRes.ok) {
                    const genData = await genRes.json();
                    const parsed = extractJson(genData?.response || "");
                    if (parsed) llmResult = normaliseLlm(parsed);
                    else parseError = true;
                } else if (genRes.status === 404) {
                    return NextResponse.json(
                        { error: `Model "${selectedModel}" not found. Run: ollama pull ${selectedModel}`, ollamaError: true },
                        { status: 404 }
                    );
                }
            } else {
                throw new Error(`Ollama error ${response.status}`);
            }
        } catch (fetchErr) {
            const msg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
            if (msg.includes("ECONNREFUSED") || msg.includes("fetch failed")) {
                return NextResponse.json(
                    { error: "Cannot connect to Ollama. Run: ollama serve", ollamaError: true },
                    { status: 503 }
                );
            }
            // LLM failed but rules still work — continue with rules-only result
            console.error("[llm] fetch failed, falling back to rules only:", msg);
        }

        // Step 3: If LLM failed, build a rules-only result
        if (!llmResult) {
            const ruleOnly = mergeResults(rules,
                {
                    verdict: rules.spamScore >= 40 ? "SPAM" : "NOT SPAM",
                    confidence: rules.spamScore >= 40 ? rules.spamScore : 100 - rules.spamScore,
                    riskLevel: rules.spamScore >= 80 ? "HIGH" : rules.spamScore >= 40 ? "MEDIUM" : "LOW",
                    reasons: rules.signals.length > 0 ? rules.signals.map(s => `Detected: ${s}`) : ["No spam signals detected"],
                    spamIndicators: rules.signals,
                    summary: "Classified by rule-based analysis (LLM unavailable).",
                },
                sender, subject, body
            );
            return NextResponse.json({ analysis: ruleOnly, model: selectedModel, parseError });
        }

        // Step 4: Merge rule-based + LLM results
        const analysis = mergeResults(rules, llmResult, sender, subject, body);
        console.log(`[final] verdict=${analysis.verdict} confidence=${analysis.confidence} source=${analysis._source}`);

        return NextResponse.json({ analysis, model: selectedModel, parseError });

    } catch (error: unknown) {
        console.error("Route error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
