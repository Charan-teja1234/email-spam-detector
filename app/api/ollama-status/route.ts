import { NextResponse } from "next/server";

const OLLAMA_BASE_URL = process.env.OLLAMA_URL || "http://localhost:11434";

export async function GET() {
    try {
        // Hit Ollama's root endpoint — returns "Ollama is running" if alive
        const res = await fetch(`${OLLAMA_BASE_URL}/`, {
            method: "GET",
            signal: AbortSignal.timeout(3000), // 3s timeout
        });
        if (res.ok) {
            const text = await res.text();
            return NextResponse.json({ status: "online", message: text.trim() });
        }
        return NextResponse.json({ status: "offline" }, { status: 502 });
    } catch {
        return NextResponse.json({ status: "offline", error: "Cannot reach Ollama" }, { status: 503 });
    }
}
