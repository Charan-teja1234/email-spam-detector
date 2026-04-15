"use client";

import { useState, useEffect, useRef } from "react";

interface LocationData {
  ip: string;
  city: string;
  region: string;
  country: string;
  country_name: string;
  org: string;
  timezone: string;
  latitude: number;
  longitude: number;
}

interface SenderLocationData {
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

interface AnalysisResult {
  verdict: string;
  confidence: number;
  riskLevel: string;
  reasons: string[];
  spamIndicators: string[];
  summary: string;
  _corrected?: boolean;
}

const SELECTED_MODEL = "mistral";
const FLAG_URL = (code: string) => `https://flagcdn.com/48x36/${code.toLowerCase()}.png`;

// ── Inline SVG Icons ──────────────────────────────────────────────────────────
const ShieldIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);
const LockIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
  </svg>
);
const AtIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
  </svg>
);
const ChatIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
  </svg>
);
const UploadIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
);
const SpinIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);
const BrainIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
);
const MapPinIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);
const AlertIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const RefreshIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);
const SearchIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);
const TrashIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);
const PencilIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);
const PaperclipIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
  </svg>
);
const ZapIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

export default function Home() {
  const [sender, setSender] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [ollamaError, setOllamaError] = useState(false);

  const [location, setLocation] = useState<LocationData | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);

  const [senderLocation, setSenderLocation] = useState<SenderLocationData | null>(null);
  const [senderLocationLoading, setSenderLocationLoading] = useState(false);
  const [senderLocationError, setSenderLocationError] = useState("");
  const [manualIp, setManualIp] = useState("");

  const [activeTab, setActiveTab] = useState<"paste" | "upload">("paste");
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [analysisCount, setAnalysisCount] = useState(0);

  const [ollamaStatus, setOllamaStatus] = useState<"checking" | "online" | "offline">("checking");
  const [usedModel, setUsedModel] = useState("");
  const [parseError, setParseError] = useState(false);

  useEffect(() => {
    fetchLocation();
    checkOllamaStatus();
  }, []);

  const checkOllamaStatus = async () => {
    setOllamaStatus("checking");
    try {
      const res = await fetch("/api/ollama-status");
      setOllamaStatus(res.ok ? "online" : "offline");
    } catch {
      setOllamaStatus("offline");
    }
  };

  const fetchLocation = async () => {
    setLocationLoading(true);
    try {
      const ipRes = await fetch("https://api.ipify.org?format=json");
      const ipData = await ipRes.json();
      const ip = ipData.ip;
      const geoRes = await fetch(`https://ipapi.co/${ip}/json/`);
      const geoData = await geoRes.json();
      setLocation({
        ip: geoData.ip || ip,
        city: geoData.city || "Unknown",
        region: geoData.region || "Unknown",
        country: geoData.country || "XX",
        country_name: geoData.country_name || "Unknown",
        org: geoData.org || "Unknown ISP",
        timezone: geoData.timezone || "Unknown",
        latitude: geoData.latitude || 0,
        longitude: geoData.longitude || 0,
      });
    } catch {
      setLocation(null);
    } finally {
      setLocationLoading(false);
    }
  };

  const fetchSenderLocation = async (ipOverride?: string) => {
    if (!sender && !body && !ipOverride) return;
    setSenderLocationLoading(true);
    setSenderLocation(null);
    setSenderLocationError("");
    try {
      const res = await fetch("/api/sender-location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: ipOverride || sender,
          body: ipOverride ? undefined : body,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not resolve sender location");
      setSenderLocation(data);
      setManualIp("");
    } catch (err: unknown) {
      setSenderLocationError(err instanceof Error ? err.message : "Could not resolve sender location");
    } finally {
      setSenderLocationLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const subjectMatch = text.match(/^Subject:\s*(.+)$/im);
      const fromMatch = text.match(/^From:\s*(.+)$/im);
      const bodyStart = text.indexOf("\n\n");
      if (subjectMatch) setSubject(subjectMatch[1].trim());
      if (fromMatch) setSender(fromMatch[1].trim());
      setBody(bodyStart > -1 ? text.slice(bodyStart).trim() : text);
    };
    reader.readAsText(file);
  };

  const analyzeEmail = async () => {
    if (!body.trim() && !subject.trim()) {
      setError("Please provide email content to analyze.");
      return;
    }
    setLoading(true);
    setError("");
    setOllamaError(false);
    setParseError(false);
    setResult(null);
    setUsedModel("");
    setSenderLocation(null);
    setSenderLocationError("");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sender, subject, body, model: SELECTED_MODEL }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOllamaError(data.ollamaError === true);
        throw new Error(data.error || "Analysis failed");
      }
      setResult(data.analysis);
      setUsedModel(data.model || SELECTED_MODEL);
      setParseError(data.parseError === true);
      setAnalysisCount((c) => c + 1);
      setOllamaStatus("online");
      // Always trace sender location regardless of spam/not-spam verdict
      setTimeout(() => fetchSenderLocation(), 100);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setSender(""); setSubject(""); setBody("");
    setResult(null); setError(""); setOllamaError(false);
    setParseError(false); setFileName(""); setUsedModel("");
    setSenderLocation(null); setSenderLocationError("");
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case "CRITICAL": return "bg-red-500/20 text-red-300 border-red-500/30";
      case "HIGH": return "bg-orange-500/20 text-orange-300 border-orange-500/30";
      case "MEDIUM": return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      default: return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
    }
  };

  const getRiskDot = (risk: string) => {
    switch (risk) {
      case "CRITICAL": return "bg-red-400";
      case "HIGH": return "bg-orange-400";
      case "MEDIUM": return "bg-yellow-400";
      default: return "bg-emerald-400";
    }
  };

  const getConfidenceBar = (confidence: number) => {
    if (confidence >= 80) return "from-red-500 to-rose-600";
    if (confidence >= 60) return "from-orange-500 to-amber-500";
    return "from-emerald-500 to-teal-500";
  };

  const resolvedFromLabel = (geo: SenderLocationData) => {
    switch (geo.resolvedFrom) {
      case "header": return { label: "IP from email headers", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" };
      case "dns": return { label: `DNS resolved: ${geo.resolvedDomain || "domain"}`, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20" };
      case "direct": return { label: "Direct IP in sender", color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" };
      case "domain": return { label: `Domain traced: ${geo.resolvedDomain || "sender domain"}`, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" };
    }
  };

  return (
    <div className="min-h-screen bg-[#060a12] text-white font-sans overflow-x-hidden">

      {/* ── Ambient background ────────────────────────────────────────────── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none select-none">
        <div className="absolute -top-60 -right-60 w-[700px] h-[700px] bg-violet-700/8 rounded-full blur-3xl" />
        <div className="absolute -bottom-60 -left-60 w-[600px] h-[600px] bg-cyan-700/8 rounded-full blur-3xl" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-indigo-700/4 rounded-full blur-3xl" />
        {/* subtle grid */}
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.6) 1px,transparent 1px)", backgroundSize: "48px 48px" }} />
      </div>

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className="relative z-20 border-b border-white/[0.06] backdrop-blur-xl bg-white/[0.015] sticky top-0">
        <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/25 ring-1 ring-violet-400/20">
              <ShieldIcon className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white leading-none">SpamShield <span className="text-violet-400">AI</span></h1>
              <p className="text-[10px] text-white/35 mt-0.5 leading-none">Powered by Mistral 7B</p>
            </div>
          </div>

          {/* Status pills */}
          <div className="flex items-center gap-2">
            <button
              onClick={checkOllamaStatus}
              title="Refresh AI status"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-medium transition-all cursor-pointer ${ollamaStatus === "online" ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/15" :
                ollamaStatus === "offline" ? "bg-red-500/10 border-red-500/25 text-red-400 hover:bg-red-500/15" :
                  "bg-white/5 border-white/10 text-white/40"
                }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${ollamaStatus === "online" ? "bg-emerald-400 animate-pulse" :
                ollamaStatus === "offline" ? "bg-red-400" : "bg-white/40 animate-pulse"
                }`} />
              {ollamaStatus === "online" ? "AI Online" : ollamaStatus === "offline" ? "AI Offline" : "Checking…"}
            </button>

            {analysisCount > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-[11px] text-violet-300 font-medium">
                <ZapIcon className="w-3 h-3" />
                {analysisCount} scan{analysisCount > 1 ? "s" : ""}
              </div>
            )}

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-[11px] text-white/50">
              <LockIcon className="w-3 h-3 text-violet-400" />
              100% Private
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-5 py-10">

        {/* ── Hero ────────────────────────────────────────────────────────── */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium mb-5 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            Mistral 7B · Local AI · No API Key
          </div>
          <h2 className="text-5xl md:text-6xl font-black mb-4 leading-[1.08] tracking-tight">
            <span className="text-white">Detect Email </span>
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">Spam</span>
            <br />
            <span className="text-white/60 text-4xl md:text-5xl font-bold">Instantly &amp; Privately</span>
          </h2>
          <p className="text-white/45 text-base max-w-lg mx-auto leading-relaxed">
            Paste any email. Mistral AI detects spam locally and traces the sender&apos;s IP origin in real time.
          </p>
        </div>

        {/* ── Offline Banner ───────────────────────────────────────────────── */}
        {ollamaStatus === "offline" && (
          <div className="mb-8 p-5 rounded-2xl bg-amber-500/8 border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center flex-shrink-0">
              <AlertIcon className="w-5 h-5 text-amber-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-amber-300 text-sm mb-1">Ollama is not running</p>
              <p className="text-white/45 text-xs mb-3">Start Ollama to enable AI analysis:</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { n: 1, label: <><a href="https://ollama.com/download" target="_blank" rel="noreferrer" className="text-cyan-400 underline underline-offset-2">Download Ollama</a></> },
                  { n: 2, label: <><code className="px-2 py-0.5 rounded-md bg-white/10 text-cyan-300 font-mono text-xs">ollama pull mistral</code></> },
                  { n: 3, label: <span className="text-white/50">Runs automatically in system tray</span> },
                ].map(({ n, label }) => (
                  <div key={n} className="flex items-center gap-1.5 text-xs">
                    <span className="w-4.5 h-4.5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-[10px] flex-shrink-0">{n}</span>
                    {label}
                  </div>
                ))}
              </div>
            </div>
            <button onClick={checkOllamaStatus} className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-300 text-xs font-semibold hover:bg-amber-500/25 transition-all flex-shrink-0">
              Retry
            </button>
          </div>
        )}

        <div className="grid lg:grid-cols-[1fr_320px] gap-6">

          {/* ════════════════════════════════════════════════════════════════
              MAIN COLUMN
          ════════════════════════════════════════════════════════════════ */}
          <div className="space-y-5">

            {/* Tab Bar */}
            <div className="flex gap-1.5 p-1 bg-white/[0.04] rounded-xl border border-white/[0.07] w-fit">
              {(["paste", "upload"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === tab
                    ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25"
                    : "text-white/40 hover:text-white/70"
                    }`}
                >
                  {tab === "paste"
                    ? <><PencilIcon className="w-3.5 h-3.5" /> Paste Email</>
                    : <><PaperclipIcon className="w-3.5 h-3.5" /> Upload File</>}
                </button>
              ))}
            </div>

            {/* Input card */}
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-xl p-6 space-y-4 shadow-xl shadow-black/20">

              {/* File upload zone */}
              {activeTab === "upload" && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-white/10 rounded-xl p-8 text-center cursor-pointer hover:border-violet-500/40 hover:bg-violet-500/[0.03] transition-all group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-3 group-hover:bg-violet-500/10 transition-all">
                    <UploadIcon className="w-7 h-7 text-white/30 group-hover:text-violet-400 transition-colors" />
                  </div>
                  {fileName
                    ? <p className="text-violet-300 font-semibold">{fileName}</p>
                    : <>
                      <p className="text-white/55 font-semibold mb-1">Drop .eml or .txt file here</p>
                      <p className="text-white/25 text-sm">or click to browse</p>
                    </>
                  }
                  <input ref={fileInputRef} type="file" accept=".eml,.txt,.msg" className="hidden" onChange={handleFileUpload} />
                </div>
              )}

              {/* Sender */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-white/40 uppercase tracking-widest">
                  <AtIcon className="w-3.5 h-3.5 text-violet-400/70" /> Sender (From)
                </label>
                <div className="relative">
                  <AtIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                  <input
                    type="text"
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    placeholder="sender@example.com"
                    className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-3 text-white placeholder-white/20 text-sm focus:outline-none focus:border-violet-500/50 focus:bg-violet-500/[0.04] transition-all"
                  />
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-white/40 uppercase tracking-widest">
                  <ChatIcon className="w-3.5 h-3.5 text-violet-400/70" /> Subject Line
                </label>
                <div className="relative">
                  <ChatIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Email subject…"
                    className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-3 text-white placeholder-white/20 text-sm focus:outline-none focus:border-violet-500/50 focus:bg-violet-500/[0.04] transition-all"
                  />
                </div>
              </div>

              {/* Body */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-white/40 uppercase tracking-widest">
                  <PencilIcon className="w-3.5 h-3.5 text-violet-400/70" />
                  Email Body <span className="text-violet-400 normal-case font-normal ml-0.5">*</span>
                  <span className="text-white/25 normal-case font-normal tracking-normal ml-1">— include raw headers for best IP detection</span>
                </label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Paste the full email content here (including headers)…"
                  rows={9}
                  className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white placeholder-white/20 text-sm focus:outline-none focus:border-violet-500/50 focus:bg-violet-500/[0.04] transition-all resize-none leading-relaxed"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={analyzeEmail}
                  disabled={loading || ollamaStatus === "offline"}
                  id="analyze-btn"
                  className="flex-1 relative overflow-hidden flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold text-sm hover:from-violet-500 hover:to-indigo-500 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  {loading ? (
                    <><SpinIcon className="w-4 h-4 animate-spin" /> Analyzing… (10–30s)</>
                  ) : (
                    <><BrainIcon className="w-4 h-4" /> Analyze Email</>
                  )}
                  <span className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-500 skew-x-12 pointer-events-none" />
                </button>
                <button
                  onClick={clearAll}
                  id="clear-btn"
                  title="Clear all fields"
                  className="px-4 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white/50 hover:text-white hover:bg-white/[0.08] transition-all"
                >
                  <TrashIcon className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Error */}
              {error && (
                <div className="flex flex-col gap-3 p-4 rounded-xl bg-red-500/8 border border-red-500/20 text-red-300 text-sm">
                  <div className="flex items-start gap-3">
                    <AlertIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-400" />
                    <span className="leading-relaxed">{error}</span>
                  </div>
                  {ollamaError && (
                    <div className="pl-7 space-y-1 text-xs text-red-200/60 border-t border-red-500/15 pt-3">
                      <p>• Ensure Ollama is installed and running</p>
                      <p>• Pull the model: <code className="font-mono text-cyan-300">ollama pull mistral</code></p>
                      <p>• On Windows, Ollama auto-starts in the system tray</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Result Card ─────────────────────────────────────────────── */}
            {result && (
              <div
                className={`rounded-2xl border backdrop-blur-xl p-6 space-y-6 shadow-2xl ${result.verdict === "SPAM"
                  ? "bg-gradient-to-br from-red-500/10 via-red-900/5 to-transparent border-red-500/25 shadow-red-900/20"
                  : "bg-gradient-to-br from-emerald-500/10 via-emerald-900/5 to-transparent border-emerald-500/25 shadow-emerald-900/20"
                  }`}
                style={{ animation: "fadeUp .4s ease forwards" }}
              >
                {/* Parse error */}
                {parseError && (
                  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/20 text-xs">
                    <AlertIcon className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-amber-300 font-semibold mb-0.5">Unstructured model output</p>
                      <p className="text-white/45 leading-relaxed">
                        <span className="font-mono text-violet-300">{usedModel}</span> didn&apos;t follow JSON format — result may be inaccurate.
                      </p>
                    </div>
                  </div>
                )}

                {/* Verdict hero */}
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl shadow-xl ring-1 ${result.verdict === "SPAM"
                      ? "bg-red-500/15 shadow-red-500/20 ring-red-500/25"
                      : "bg-emerald-500/15 shadow-emerald-500/20 ring-emerald-500/25"
                      }`}>
                      {result.verdict === "SPAM" ? "🚨" : "✅"}
                    </div>
                    <div>
                      <div className={`text-4xl font-black tracking-tight leading-none ${result.verdict === "SPAM" ? "text-red-400" : "text-emerald-400"}`}>
                        {result.verdict}
                      </div>
                      <div className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${getRiskBadge(result.riskLevel)}`}>
                        <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${getRiskDot(result.riskLevel)}`} />
                        {result.riskLevel} RISK
                      </div>
                      {usedModel && (
                        <div className="text-[11px] text-white/30 mt-1.5 flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-violet-300/70">{usedModel}</span>
                          {result._corrected && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[10px] font-bold">⚡ auto-corrected</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Confidence ring */}
                  <div className="text-center">
                    <div className="relative w-20 h-20">
                      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                        <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                        <circle
                          cx="40" cy="40" r="32" fill="none"
                          stroke={result.confidence >= 80 ? "#f87171" : result.confidence >= 60 ? "#fb923c" : "#34d399"}
                          strokeWidth="6" strokeLinecap="round"
                          strokeDasharray={`${(result.confidence / 100) * 201} 201`}
                          style={{ transition: "stroke-dasharray 1s ease" }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-black text-white leading-none">{result.confidence}%</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-white/35 mt-1.5 font-medium">Confidence</p>
                  </div>
                </div>

                {/* Summary quote */}
                <blockquote className="border-l-2 border-white/15 pl-4 text-white/60 text-sm leading-relaxed italic">
                  &ldquo;{result.summary}&rdquo;
                </blockquote>

                {/* Reasons */}
                <div>
                  <h3 className="text-[11px] font-bold text-white/35 uppercase tracking-widest mb-3">Analysis Reasons</h3>
                  <ul className="space-y-2">
                    {result.reasons?.map((reason, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-white/65">
                        <span className="w-5 h-5 rounded-full bg-white/[0.07] flex items-center justify-center text-[11px] text-white/40 flex-shrink-0 mt-0.5 font-mono">{i + 1}</span>
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Spam indicators */}
                {result.spamIndicators?.length > 0 && (
                  <div>
                    <h3 className="text-[11px] font-bold text-red-400/70 uppercase tracking-widest mb-3">Spam Indicators</h3>
                    <div className="flex flex-wrap gap-2">
                      {result.spamIndicators.map((ind, i) => (
                        <span key={i} className="px-3 py-1 rounded-full bg-red-500/12 border border-red-500/20 text-red-300 text-xs font-medium">
                          {ind}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sender IP Location — always shown */}
                <div className={`pt-5 border-t ${result.verdict === "SPAM" ? "border-red-500/15" : "border-emerald-500/15"}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className={`font-bold text-sm flex items-center gap-2 ${result.verdict === "SPAM" ? "text-red-300" : "text-emerald-300"}`}>
                      <MapPinIcon className="w-4 h-4" /> Sender IP Trace
                    </h3>
                    {!senderLocationLoading && !senderLocation && !senderLocationError && (
                      <button
                        onClick={() => fetchSenderLocation()}
                        className={`text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all ${result.verdict === "SPAM"
                          ? "bg-red-500/12 border-red-500/20 text-red-300 hover:bg-red-500/20"
                          : "bg-emerald-500/12 border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20"
                          }`}
                      >
                        <RefreshIcon className="w-3 h-3" /> Retry
                      </button>
                    )}
                  </div>

                  {senderLocationLoading && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2.5 text-sm text-white/45">
                        <SpinIcon className={`w-4 h-4 animate-spin ${result.verdict === "SPAM" ? "text-red-400" : "text-emerald-400"}`} />
                        Tracing sender via DNS &amp; geolocation…
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className={`h-10 rounded-xl animate-pulse ${result.verdict === "SPAM" ? "bg-red-500/8" : "bg-emerald-500/8"}`} />
                        ))}
                      </div>
                    </div>
                  )}

                  {senderLocationError && !senderLocationLoading && (
                    <div className="space-y-3">
                      <div className="p-4 rounded-xl bg-amber-500/6 border border-amber-500/18">
                        <p className="text-amber-300 text-sm font-semibold mb-1 flex items-center gap-1.5"><AlertIcon className="w-4 h-4" /> Trace failed</p>
                        <p className="text-white/40 text-xs leading-relaxed">{senderLocationError}</p>
                        <p className="text-white/25 text-xs mt-2">Common causes: domain behind privacy proxy, CDN, or Gmail/Outlook strips original IPs.</p>
                      </div>
                      {/* Manual IP */}
                      <div className="p-4 rounded-xl bg-white/[0.025] border border-white/[0.08] space-y-3">
                        <p className="text-white/55 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <SearchIcon className="w-3.5 h-3.5 text-violet-400" /> Manual IP Lookup
                        </p>
                        <p className="text-white/30 text-xs">If you know the sender&apos;s IP (from raw email headers), enter it below:</p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={manualIp}
                            onChange={(e) => setManualIp(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && manualIp.trim() && fetchSenderLocation(manualIp.trim())}
                            placeholder="e.g. 185.220.101.47"
                            className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white placeholder-white/20 text-xs font-mono focus:outline-none focus:border-violet-500/50 transition-all"
                          />
                          <button
                            onClick={() => manualIp.trim() && fetchSenderLocation(manualIp.trim())}
                            disabled={!manualIp.trim()}
                            className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Trace
                          </button>
                        </div>
                        <p className="text-white/22 text-xs">💡 Gmail: open email → ⋮ → &quot;Show original&quot; → look for <code className="text-cyan-300 font-mono">X-Originating-IP</code></p>
                      </div>
                    </div>
                  )}

                  {senderLocation && !senderLocationLoading && (
                    <div className="space-y-4" style={{ animation: "fadeUp .4s ease forwards" }}>
                      {/* Source badge */}
                      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${resolvedFromLabel(senderLocation).bg} ${resolvedFromLabel(senderLocation).color}`}>
                        {resolvedFromLabel(senderLocation).label}
                      </div>

                      {/* Country hero */}
                      <div className={`flex items-center gap-4 p-4 rounded-2xl border ring-1 ${result.verdict === "SPAM"
                        ? "bg-red-500/8 border-red-500/18 ring-red-500/10"
                        : "bg-emerald-500/8 border-emerald-500/18 ring-emerald-500/10"
                        }`}>
                        <img
                          src={FLAG_URL(senderLocation.country)}
                          alt={senderLocation.country_name}
                          className="w-12 h-9 rounded-md object-cover shadow-lg ring-1 ring-white/10"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                        />
                        <div>
                          <p className="text-white font-bold text-lg leading-tight">{senderLocation.country_name}</p>
                          <p className="text-white/45 text-sm">{senderLocation.city}, {senderLocation.region}</p>
                        </div>
                        <div className="ml-auto text-right">
                          <p className={`font-mono text-sm font-bold ${result.verdict === "SPAM" ? "text-red-300" : "text-emerald-300"}`}>{senderLocation.ip}</p>
                          <p className="text-white/35 text-xs mt-0.5">Sender IP</p>
                        </div>
                      </div>

                      {/* Detail grid */}
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: "ISP / Org", value: senderLocation.org },
                          { label: "Timezone", value: senderLocation.timezone },
                          { label: "ASN", value: senderLocation.asn || "N/A" },
                          { label: "Coordinates", value: `${senderLocation.latitude.toFixed(2)}, ${senderLocation.longitude.toFixed(2)}` },
                        ].map(({ label, value }) => (
                          <div key={label} className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                            <p className="text-white/35 text-[10px] font-semibold uppercase tracking-wider mb-1">{label}</p>
                            <p className="text-white/75 text-xs font-medium truncate" title={value}>{value}</p>
                          </div>
                        ))}
                      </div>

                      {/* Map */}
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${senderLocation.latitude}&mlon=${senderLocation.longitude}&zoom=8`}
                        target="_blank" rel="noopener noreferrer"
                        className={`block group rounded-xl overflow-hidden border ring-1 ${result.verdict === "SPAM"
                          ? "border-red-500/18 ring-red-500/8"
                          : "border-emerald-500/18 ring-emerald-500/8"
                          }`}
                      >
                        <div className="relative">
                          <img
                            src={`https://staticmap.openstreetmap.de/staticmap.php?center=${senderLocation.latitude},${senderLocation.longitude}&zoom=5&size=600x180&markers=${senderLocation.latitude},${senderLocation.longitude},${result.verdict === "SPAM" ? "red" : "green"}`}
                            alt="Sender location map"
                            className="w-full opacity-60 group-hover:opacity-85 transition-opacity duration-300"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                          />
                          <div className="absolute inset-0 flex items-end justify-end p-3 pointer-events-none">
                            <span className="text-xs text-white/70 bg-black/60 px-2.5 py-1 rounded-full backdrop-blur-sm flex items-center gap-1">
                              <MapPinIcon className="w-3 h-3" />
                              {senderLocation.city}, {senderLocation.country} — click to open map
                            </span>
                          </div>
                        </div>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ════════════════════════════════════════════════════════════════
              SIDEBAR
          ════════════════════════════════════════════════════════════════ */}
          <div className="space-y-4">

            {/* Your Location */}
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-xl p-5 shadow-xl shadow-black/10">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/12 border border-cyan-500/20 flex items-center justify-center">
                  <MapPinIcon className="w-4 h-4 text-cyan-400" />
                </div>
                <h3 className="font-bold text-sm text-white/80">Your Location</h3>
                <button onClick={fetchLocation} className="ml-auto text-white/25 hover:text-white/55 transition-colors" title="Refresh">
                  <RefreshIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              {locationLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((i) => <div key={i} className="h-8 rounded-lg bg-white/[0.04] animate-pulse" />)}
                </div>
              ) : location ? (
                <div className="space-y-1.5">
                  {[
                    { k: "IP", v: location.ip, mono: true },
                    { k: "Country", v: `${location.country_name} (${location.country})` },
                    { k: "Region", v: location.region },
                    { k: "City", v: location.city },
                    { k: "Timezone", v: location.timezone },
                    { k: "ISP", v: location.org },
                  ].map(({ k, v, mono }) => (
                    <div key={k} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                      <span className="text-white/35 text-xs font-medium">{k}</span>
                      <span className={`text-white/75 text-xs font-semibold truncate ml-2 max-w-[160px] text-right ${mono ? "font-mono" : ""}`}>{v}</span>
                    </div>
                  ))}
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}&zoom=10`}
                    target="_blank" rel="noopener noreferrer"
                    className="block mt-2 rounded-xl overflow-hidden border border-white/[0.06] group"
                  >
                    <img
                      src={`https://staticmap.openstreetmap.de/staticmap.php?center=${location.latitude},${location.longitude}&zoom=6&size=300x110&markers=${location.latitude},${location.longitude},blue`}
                      alt="Your location map"
                      className="w-full opacity-55 group-hover:opacity-80 transition-opacity duration-300"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  </a>
                </div>
              ) : (
                <p className="text-white/30 text-sm">Unable to detect location</p>
              )}
            </div>

            {/* AI Info card */}
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-xl p-5 shadow-xl shadow-black/10">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-violet-500/12 border border-violet-500/20 flex items-center justify-center">
                  <BrainIcon className="w-4 h-4 text-violet-400" />
                </div>
                <h3 className="font-bold text-sm text-white/80">AI Engine</h3>
              </div>
              <div className="space-y-3">
                {[
                  { label: "Model", value: "Mistral 7B", color: "text-violet-300" },
                  { label: "Backend", value: "Ollama (local)", color: "text-cyan-300" },
                  { label: "Privacy", value: "100% on-device", color: "text-emerald-300" },
                  { label: "API Key", value: "Not required", color: "text-white/55" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                    <span className="text-white/35 text-xs font-medium">{label}</span>
                    <span className={`text-xs font-bold ${color}`}>{value}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* ══════════════════════════════════════════════════════════════════════
          GUIDE SECTION — How It Works + How to download .eml
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="relative z-10 border-t border-white/[0.05] mt-8 pt-16 pb-20">
        <div className="max-w-7xl mx-auto px-5">

          {/* Section header */}
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-medium mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Quick Start Guide
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
              How to Use <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">SpamShield AI</span>
            </h2>
            <p className="text-white/40 text-base max-w-lg mx-auto">Everything you need to get started — from exporting emails to reading results.</p>
          </div>

          {/* ── How It Works — 4 steps ─────────────────────────────────────── */}
          <div className="mb-16">
            <h3 className="text-xs font-bold text-white/30 uppercase tracking-widest mb-6 flex items-center gap-2">
              <span className="w-6 h-px bg-white/20" /> How It Works <span className="w-6 h-px bg-white/20" />
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: "01",
                  icon: (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  ),
                  title: "Input Your Email",
                  desc: "Paste email content directly, or upload a .eml / .txt file. Include raw headers for best IP accuracy.",
                  color: "from-violet-500/20 to-violet-600/5",
                  border: "border-violet-500/20",
                  icon_bg: "bg-violet-500/15 text-violet-400",
                  num_color: "text-violet-500/40",
                },
                {
                  step: "02",
                  icon: (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  ),
                  title: "AI Analyzes Locally",
                  desc: "Mistral 7B runs 100% on your device via Ollama. No data is sent to any cloud. Fast, private, accurate.",
                  color: "from-indigo-500/20 to-indigo-600/5",
                  border: "border-indigo-500/20",
                  icon_bg: "bg-indigo-500/15 text-indigo-400",
                  num_color: "text-indigo-500/40",
                },
                {
                  step: "03",
                  icon: (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  ),
                  title: "Get Spam Verdict",
                  desc: "Receive a SPAM or NOT SPAM verdict with confidence score, risk level, and detailed reasoning.",
                  color: "from-cyan-500/20 to-cyan-600/5",
                  border: "border-cyan-500/20",
                  icon_bg: "bg-cyan-500/15 text-cyan-400",
                  num_color: "text-cyan-500/40",
                },
                {
                  step: "04",
                  icon: (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  ),
                  title: "Trace Sender Origin",
                  desc: "The sender's IP is resolved via DNS & SPF records and geolocated on an interactive map.",
                  color: "from-emerald-500/20 to-emerald-600/5",
                  border: "border-emerald-500/20",
                  icon_bg: "bg-emerald-500/15 text-emerald-400",
                  num_color: "text-emerald-500/40",
                },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`relative rounded-2xl bg-gradient-to-br ${s.color} border ${s.border} backdrop-blur-xl p-6 group hover:scale-[1.02] transition-transform duration-300`}
                >
                  {/* Step number watermark */}
                  <div className={`absolute top-4 right-5 text-5xl font-black ${s.num_color} select-none leading-none`}>{s.step}</div>
                  {/* Icon */}
                  <div className={`w-11 h-11 rounded-xl ${s.icon_bg} flex items-center justify-center mb-4 ring-1 ring-white/10`}>
                    {s.icon}
                  </div>
                  <h4 className="font-bold text-white/90 text-sm mb-2">{s.title}</h4>
                  <p className="text-white/45 text-xs leading-relaxed">{s.desc}</p>
                  {/* Connector arrow (not on last) */}
                  {i < 3 && (
                    <div className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-[#060a12] border border-white/10 items-center justify-center">
                      <svg className="w-3 h-3 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── EML Download Guide ─────────────────────────────────────────── */}
          <div>
            <h3 className="text-xs font-bold text-white/30 uppercase tracking-widest mb-6 flex items-center gap-2">
              <span className="w-6 h-px bg-white/20" /> How to Export Emails as .eml Files <span className="w-6 h-px bg-white/20" />
            </h3>

            {/* Tip banner */}
            <div className="mb-6 p-4 rounded-2xl bg-violet-500/8 border border-violet-500/18 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-violet-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg className="w-4 h-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-violet-300 text-sm font-semibold mb-0.5">Why use .eml files?</p>
                <p className="text-white/40 text-xs leading-relaxed">
                  Exporting the full .eml file preserves all email headers — including <code className="text-cyan-300 font-mono">Received: from</code> and <code className="text-cyan-300 font-mono">X-Originating-IP</code> fields — which are essential for accurate sender IP geolocation. Pasting just the body text works for spam detection but won&apos;t give you a location trace.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">

              {/* Gmail */}
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] backdrop-blur-xl overflow-hidden group hover:border-red-500/30 transition-all duration-300">
                <div className="p-4 border-b border-white/[0.06] flex items-center gap-3 bg-red-500/5">
                  <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/25 flex items-center justify-center text-lg flex-shrink-0">
                    {/* Gmail G icon */}
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white/90">Gmail</h4>
                    <p className="text-white/35 text-[11px]">web.google.com</p>
                  </div>
                </div>
                <div className="p-4 space-y-2.5">
                  {[
                    { n: 1, text: "Open the suspicious email" },
                    { n: 2, text: <>Click the <span className="text-white/70 font-semibold">⋮ three-dot menu</span> (top-right of email)</> },
                    { n: 3, text: <>Select <span className="font-mono text-cyan-300 text-[11px] px-1.5 py-0.5 bg-white/5 rounded">Download message</span></> },
                    { n: 4, text: "A .eml file will download — upload it here!" },
                  ].map(({ n, text }) => (
                    <div key={n} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-red-500/15 border border-red-500/20 text-red-300 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{n}</span>
                      <p className="text-white/50 text-xs leading-relaxed">{text}</p>
                    </div>
                  ))}
                  <div className="mt-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="text-white/25 text-[11px]">💡 Tip: Also try <span className="text-cyan-300 font-mono">Show original</span> to copy raw headers for better IP tracing.</p>
                  </div>
                </div>
              </div>

              {/* Outlook */}
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] backdrop-blur-xl overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
                <div className="p-4 border-b border-white/[0.06] flex items-center gap-3 bg-blue-500/5">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center flex-shrink-0">
                    {/* Outlook icon */}
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <rect x="2" y="4" width="13" height="16" rx="2" fill="#0078D4" />
                      <rect x="9" y="8" width="13" height="10" rx="1.5" fill="#50D9FF" fillOpacity=".9" />
                      <path d="M9 8l6.5 5L22 8" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
                      <circle cx="8" cy="12" r="3" fill="#fff" fillOpacity=".9" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white/90">Outlook</h4>
                    <p className="text-white/35 text-[11px]">Desktop &amp; Web</p>
                  </div>
                </div>
                <div className="p-4 space-y-2.5">
                  {[
                    { n: 1, text: <>Open the email in <span className="text-white/70 font-semibold">Outlook Desktop</span></> },
                    { n: 2, text: <>Go to <span className="font-mono text-cyan-300 text-[11px] px-1.5 py-0.5 bg-white/5 rounded">File → Save As</span></> },
                    { n: 3, text: <>Choose format: <span className="font-mono text-cyan-300 text-[11px] px-1.5 py-0.5 bg-white/5 rounded">Outlook Message Format (.msg)</span> or <span className="font-mono text-cyan-300 text-[11px] px-1.5 py-0.5 bg-white/5 rounded">Text Only</span></> },
                    { n: 4, text: "Upload the saved file here for analysis" },
                  ].map(({ n, text }) => (
                    <div key={n} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-blue-500/15 border border-blue-500/20 text-blue-300 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{n}</span>
                      <p className="text-white/50 text-xs leading-relaxed">{text}</p>
                    </div>
                  ))}
                  <div className="mt-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="text-white/25 text-[11px]">💡 Web: Click ⋯ → <span className="text-cyan-300 font-mono">View → View message source</span> to copy raw headers.</p>
                  </div>
                </div>
              </div>

              {/* Apple Mail */}
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] backdrop-blur-xl overflow-hidden group hover:border-sky-500/30 transition-all duration-300">
                <div className="p-4 border-b border-white/[0.06] flex items-center gap-3 bg-sky-500/5">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <rect x="2" y="5" width="20" height="14" rx="2.5" fill="#1D6FA4" />
                      <path d="M2 8l10 7 10-7" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
                      <path d="M12 15l-4-3.5M12 15l4-3.5" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".5" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white/90">Apple Mail</h4>
                    <p className="text-white/35 text-[11px]">macOS / iOS</p>
                  </div>
                </div>
                <div className="p-4 space-y-2.5">
                  {[
                    { n: 1, text: "Open the email in Apple Mail (macOS)" },
                    { n: 2, text: <>Drag the email from the message list to your <span className="text-white/70 font-semibold">Desktop or Finder</span></> },
                    { n: 3, text: <>Or: <span className="font-mono text-cyan-300 text-[11px] px-1.5 py-0.5 bg-white/5 rounded">File → Save As → Raw Message Source (.eml)</span></> },
                    { n: 4, text: "Upload the .eml file here for analysis" },
                  ].map(({ n, text }) => (
                    <div key={n} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-sky-500/15 border border-sky-500/20 text-sky-300 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{n}</span>
                      <p className="text-white/50 text-xs leading-relaxed">{text}</p>
                    </div>
                  ))}
                  <div className="mt-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="text-white/25 text-[11px]">💡 View headers: <span className="text-cyan-300 font-mono">View → Message → All Headers</span> then copy &amp; paste.</p>
                  </div>
                </div>
              </div>

              {/* Thunderbird / Generic */}
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] backdrop-blur-xl overflow-hidden group hover:border-orange-500/30 transition-all duration-300">
                <div className="p-4 border-b border-white/[0.06] flex items-center gap-3 bg-orange-500/5">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" fill="#FF6611" fillOpacity=".8" />
                      <circle cx="12" cy="12" r="5" fill="#0B73B8" />
                      <circle cx="12" cy="12" r="2.5" fill="#fff" fillOpacity=".9" />
                      <path d="M12 3C12 3 16 6 20 9" stroke="#FF6611" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white/90">Thunderbird</h4>
                    <p className="text-white/35 text-[11px]">+ Yahoo / Others</p>
                  </div>
                </div>
                <div className="p-4 space-y-2.5">
                  {[
                    { n: 1, text: "Open the email in Thunderbird" },
                    { n: 2, text: <>Click <span className="font-mono text-cyan-300 text-[11px] px-1.5 py-0.5 bg-white/5 rounded">More → Save As → File</span> from the toolbar</> },
                    { n: 3, text: "Save as .eml to your local drive" },
                    { n: 4, text: <>For Yahoo/others: use <span className="text-white/70 font-semibold">View Raw / Show Original</span> and paste headers below</> },
                  ].map(({ n, text }) => (
                    <div key={n} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-orange-500/15 border border-orange-500/20 text-orange-300 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{n}</span>
                      <p className="text-white/50 text-xs leading-relaxed">{text}</p>
                    </div>
                  ))}
                  <div className="mt-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="text-white/25 text-[11px]">💡 Any email client: look for <span className="text-cyan-300">View Source / Raw Message</span> to get headers.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom tip strip */}
            <div className="mt-6 grid sm:grid-cols-3 gap-3">
              {[
                {
                  icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
                  color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
                  title: "Best accuracy",
                  desc: "Upload a full .eml file with all headers intact for maximum IP tracing accuracy.",
                },
                {
                  icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>,
                  color: "text-violet-400 bg-violet-500/10 border-violet-500/20",
                  title: "Quick paste",
                  desc: "Just paste the email body and subject — spam detection works, but location may be limited.",
                },
                {
                  icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
                  color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
                  title: "Manual IP",
                  desc: "Know the sender's IP? Enter it manually in the IP Lookup box after analysis for instant geolocation.",
                },
              ].map((tip, i) => (
                <div key={i} className={`flex items-start gap-3 p-4 rounded-xl border ${tip.color}`}>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${tip.color}`}>
                    {tip.icon}
                  </div>
                  <div>
                    <p className="font-bold text-xs text-white/80 mb-0.5">{tip.title}</p>
                    <p className="text-white/40 text-xs leading-relaxed">{tip.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="relative z-10 mt-16 border-t border-white/[0.05] py-6">
        <div className="max-w-7xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-white/20 text-xs flex items-center gap-2">
            <ShieldIcon className="w-3.5 h-3.5 text-violet-400/50" />
            SpamShield AI — Mistral 7B + IP geolocation
          </p>
          <p className="text-white/20 text-xs">No data leaves your machine.</p>
        </div>
      </footer>

      <style jsx global>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 9999px; }
        input::placeholder, textarea::placeholder { color: rgba(255,255,255,0.2); }
      `}</style>
    </div>
  );
}
