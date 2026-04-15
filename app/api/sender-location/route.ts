import { NextRequest, NextResponse } from "next/server";

// ─── Types ───────────────────────────────────────────────────────────────────

interface GeoData {
    ip: string;
    resolvedFrom: "header" | "dns" | "direct" | "domain";
    resolvedDomain?: string;
    city: string;
    region: string;
    country: string;
    country_name: string;
    org: string;
    timezone: string;
    latitude: number;
    longitude: number;
    asn?: string;
}

// ─── IP Helpers ──────────────────────────────────────────────────────────────

function isPrivateIp(ip: string): boolean {
    const p = ip.split(".").map(Number);
    if (p.length !== 4 || p.some(isNaN)) return true;
    if (p[0] === 10) return true;
    if (p[0] === 127) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true; // link-local
    return false;
}

function isPublicIpv4(str: string): boolean {
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(str.trim()) && !isPrivateIp(str.trim());
}

function extractDomain(sender: string): string | null {
    const m = sender.match(/@([\w.-]+\.[a-zA-Z]{2,})/);
    return m ? m[1].toLowerCase() : null;
}

// ─── Header IP Extraction ────────────────────────────────────────────────────
// The ORIGINATING sender IP is in the LAST "Received: from" header
// (emails are stacked newest-first, so the last one = where it entered the internet)

function extractIpsFromHeaders(rawText: string): string[] {
    const candidates: string[] = [];

    // Collect ALL IPs from Received: from headers
    // Pattern 1: Received: from hostname ([x.x.x.x])
    const p1Matches = [...rawText.matchAll(/Received:\s+from\s+\S+\s+\(.*?\[(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\]/gim)];
    // Pattern 2: Received: from [x.x.x.x]  (bare IP)
    const p2Matches = [...rawText.matchAll(/Received:\s+from\s+\[(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\]/gim)];
    // Pattern 3: X-Originating-IP (highest priority — set by the original MUA)
    const p3Matches = [...rawText.matchAll(/X-Originating-IP:\s*(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/gim)];
    // Pattern 4: X-Sender-IP
    const p4Matches = [...rawText.matchAll(/X-Sender-IP:\s*(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/gim)];
    // Pattern 5: X-Source-IP
    const p5Matches = [...rawText.matchAll(/X-Source-IP:\s*(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/gim)];

    // X-Originating-IP / X-Sender-IP have the highest accuracy — try these first
    for (const m of [...p3Matches, ...p4Matches, ...p5Matches]) {
        const ip = m[1];
        if (isPublicIpv4(ip)) candidates.unshift(ip); // push to front
    }

    // For Received headers: the LAST entry in the email = FIRST hop from internet.
    // Headers are stored newest-first so we REVERSE the array.
    const receivedIps = [
        ...p1Matches.map((m) => m[1]),
        ...p2Matches.map((m) => m[1]),
    ].reverse(); // now oldest-first (= original sender first)

    for (const ip of receivedIps) {
        if (isPublicIpv4(ip)) candidates.push(ip);
    }

    // Deduplicate while preserving priority order
    return [...new Set(candidates)];
}

// ─── DNS-over-HTTPS (Google & Cloudflare fallback) ───────────────────────────

async function dohResolve(hostname: string, type: "A" | "MX"): Promise<string[]> {
    // Try Google DoH first, Cloudflare as fallback
    const endpoints = [
        `https://dns.google/resolve?name=${encodeURIComponent(hostname)}&type=${type}`,
        `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`,
    ];

    for (const url of endpoints) {
        try {
            const res = await fetch(url, {
                headers: { Accept: "application/dns-json" },
                signal: AbortSignal.timeout(5000),
            });
            if (!res.ok) continue;
            const data = await res.json();
            if (!data.Answer) continue;

            if (type === "A") {
                const ips = (data.Answer as { type: number; data: string }[])
                    .filter((r) => r.type === 1)
                    .map((r) => r.data.trim())
                    .filter((ip) => isPublicIpv4(ip));
                if (ips.length > 0) return ips;
            }

            if (type === "MX") {
                const hosts = (data.Answer as { type: number; data: string }[])
                    .filter((r) => r.type === 15)
                    .sort((a, b) => {
                        // sort by priority (lower = higher priority)
                        const pa = parseInt(a.data.split(" ")[0]);
                        const pb = parseInt(b.data.split(" ")[0]);
                        return pa - pb;
                    })
                    .map((r) => {
                        const parts = r.data.split(" ");
                        return parts[parts.length - 1].replace(/\.$/, "");
                    });
                if (hosts.length > 0) return hosts;
            }
        } catch {
            // try next endpoint
        }
    }
    return [];
}

/**
 * Resolve sender domain → outgoing SMTP server IP.
 * Strategy: SPF record lookup (most accurate) → MX → A fallback.
 * NOTE: We do NOT use MX as the "sender" IP because MX = receiving server.
 *       SPF "ip4:" entries or "include:" domains tell us where they SEND from.
 */
async function resolveSenderDomainToIp(domain: string): Promise<{ ip: string; resolvedDomain: string } | null> {
    // Step 1: Try to get SPF record (TXT) → find ip4: entries
    try {
        const spfEndpoints = [
            `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=TXT`,
            `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=TXT`,
        ];
        for (const url of spfEndpoints) {
            const res = await fetch(url, {
                headers: { Accept: "application/dns-json" },
                signal: AbortSignal.timeout(5000),
            });
            if (!res.ok) continue;
            const data = await res.json();
            if (!data.Answer) continue;

            for (const record of data.Answer as { type: number; data: string }[]) {
                if (record.type !== 16) continue; // TXT
                const txt = record.data.replace(/"/g, "");
                if (!txt.startsWith("v=spf1")) continue;

                // Extract ip4: ranges — pick the first /32 or specific IP
                const ip4matches = [...txt.matchAll(/ip4:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?:\/\d+)?)/g)];
                for (const m of ip4matches) {
                    const ip = m[1].split("/")[0]; // strip CIDR
                    if (isPublicIpv4(ip)) return { ip, resolvedDomain: domain };
                }

                // Extract include: domains and resolve their A records
                const includes = [...txt.matchAll(/include:([\w.-]+)/g)];
                for (const inc of includes.slice(0, 3)) {
                    const ips = await dohResolve(inc[1], "A");
                    if (ips.length > 0) return { ip: ips[0], resolvedDomain: inc[1] };
                }
            }
        }
    } catch {
        // continue to fallback
    }

    // Step 2: Resolve the domain's A record directly (outgoing SMTP often same host)
    const aRecords = await dohResolve(domain, "A");
    if (aRecords.length > 0) return { ip: aRecords[0], resolvedDomain: domain };

    return null;
}

// ─── Geolocation — multi-provider with fallback chain ────────────────────────

async function geolocate(ip: string): Promise<Omit<GeoData, "resolvedFrom" | "resolvedDomain"> | null> {
    // Provider 1: ip-api.com (free, 45 req/min, very accurate)
    try {
        const url = `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,message,country,countryCode,regionName,city,lat,lon,timezone,org,isp,as,query`;
        const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
        if (res.ok) {
            const d = await res.json();
            if (d.status === "success") {
                return {
                    ip: d.query || ip,
                    city: d.city || "Unknown",
                    region: d.regionName || "Unknown",
                    country: d.countryCode || "XX",
                    country_name: d.country || "Unknown",
                    org: d.org || d.isp || "Unknown",
                    timezone: d.timezone || "Unknown",
                    latitude: d.lat ?? 0,
                    longitude: d.lon ?? 0,
                    asn: d.as,
                };
            }
        }
    } catch { /* try next */ }

    // Provider 2: ipwho.is (free, no key)
    try {
        const url = `https://ipwho.is/${encodeURIComponent(ip)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
        if (res.ok) {
            const d = await res.json();
            if (d.success) {
                return {
                    ip: d.ip || ip,
                    city: d.city || "Unknown",
                    region: d.region || "Unknown",
                    country: d.country_code || "XX",
                    country_name: d.country || "Unknown",
                    org: d.connection?.org || d.connection?.isp || "Unknown",
                    timezone: d.timezone?.id || "Unknown",
                    latitude: d.latitude ?? 0,
                    longitude: d.longitude ?? 0,
                    asn: d.connection?.asn ? `AS${d.connection.asn}` : undefined,
                };
            }
        }
    } catch { /* try next */ }

    // Provider 3: ipapi.co (free, 1000 req/day)
    try {
        const res = await fetch(`https://ipapi.co/${ip}/json/`, {
            headers: { "User-Agent": "SpamShieldAI/1.0" },
            signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
            const d = await res.json();
            if (!d.error) {
                return {
                    ip: d.ip || ip,
                    city: d.city || "Unknown",
                    region: d.region || "Unknown",
                    country: d.country || "XX",
                    country_name: d.country_name || "Unknown",
                    org: d.org || "Unknown",
                    timezone: d.timezone || "Unknown",
                    latitude: d.latitude ?? 0,
                    longitude: d.longitude ?? 0,
                    asn: d.asn,
                };
            }
        }
    } catch { /* exhausted */ }

    return null;
}

// ─── Main handler ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
    try {
        const { sender, body: rawBody } = await req.json();

        if (!sender && !rawBody) {
            return NextResponse.json({ error: "sender or body required" }, { status: 400 });
        }

        let geo: GeoData | null = null;
        console.log("[sender-location] sender:", sender?.slice(0, 80));

        // ── Strategy 1: Sender field IS a raw public IP ────────────────────────
        if (!geo && sender && isPublicIpv4(sender.trim())) {
            console.log("[strategy 1] direct IP:", sender.trim());
            const g = await geolocate(sender.trim());
            if (g) geo = { ...g, resolvedFrom: "direct" };
        }

        // ── Strategy 2: X-Originating-IP / Received headers ───────────────────
        //    The LAST Received header (= first hop) reveals the true originating IP.
        if (!geo && rawBody) {
            const ips = extractIpsFromHeaders(rawBody);
            console.log("[strategy 2] header IPs (priority order):", ips.slice(0, 5));
            for (const ip of ips) {
                const g = await geolocate(ip);
                if (g) {
                    geo = { ...g, resolvedFrom: "header" };
                    break;
                }
            }
        }

        // ── Strategy 3: SPF/A record of sender domain ─────────────────────────
        //    Resolves WHERE the domain sends emails FROM (not MX = receiving).
        if (!geo && sender) {
            const domain = extractDomain(sender);
            console.log("[strategy 3] resolving domain:", domain);
            if (domain) {
                const result = await resolveSenderDomainToIp(domain);
                if (result) {
                    console.log("[strategy 3] resolved to IP:", result.ip, "via", result.resolvedDomain);
                    const g = await geolocate(result.ip);
                    if (g) {
                        geo = { ...g, resolvedFrom: "dns", resolvedDomain: result.resolvedDomain };
                    }
                }
            }
        }

        // ── Strategy 4: Direct A record of sender domain (last resort) ─────────
        if (!geo && sender) {
            const domain = extractDomain(sender);
            if (domain) {
                console.log("[strategy 4] direct domain lookup:", domain);
                const g = await geolocate(domain);
                if (g) {
                    geo = { ...g, resolvedFrom: "domain", resolvedDomain: domain };
                }
            }
        }

        if (!geo) {
            return NextResponse.json(
                {
                    error: "Could not geolocate sender. The domain may be fake, expired, or behind a privacy proxy.",
                    tip: "Paste the full raw email including all Received: headers for best accuracy.",
                },
                { status: 404 }
            );
        }

        console.log("[sender-location] result:", geo.ip, geo.city, geo.country_name, `(via ${geo.resolvedFrom})`);
        return NextResponse.json(geo);

    } catch (err) {
        console.error("sender-location error:", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
