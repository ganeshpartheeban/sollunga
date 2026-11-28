"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/types";

export function Shell({ title, screen, children, wide, brand }: { title: string; screen?: string; children: React.ReactNode; wide?: boolean; brand?: string }) {
  return (
    <div className="flex-1 flex flex-col">
      <header className="flex items-center justify-between px-4 py-3 border-b border-stone-200/70 bg-white/60 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="font-semibold tracking-tight text-stone-900">
          {brand ?? "Sollunga"} <span className="text-stone-400 font-normal">·</span> <span className="text-stone-600 font-normal">{title}</span>
        </Link>
        <div className="flex items-center gap-3 text-xs text-stone-500">
          {screen && <span className="hidden sm:inline uppercase tracking-wider">{screen}</span>}
          <StatusPill />
        </div>
      </header>
      <main className={`flex-1 w-full mx-auto px-4 py-4 ${wide ? "max-w-6xl" : "max-w-xl"}`}>{children}</main>
    </div>
  );
}

export type Status = { llm: string; llmFast: string; llmStrong: string; tts: "sarvam" | "google-cloud" | "google-free"; stt: "sarvam" | "browser"; mode: "full" | "keyless"; languages: number; voiceIn: string[]; voiceOut: string[]; topLangs: Lang[] };

export function useStatus() {
  const [s, setS] = useState<Status | null>(null);
  useEffect(() => { fetch("/api/status").then((r) => r.json()).then(setS).catch(() => {}); }, []);
  return s;
}

export function StatusPill() {
  const s = useStatus();
  if (!s) return null;
  const ok = s.mode === "full";
  return (
    <span title={ok ? `Language model: ${s.llmFast} / ${s.llmStrong}` : "ANTHROPIC_API_KEY not set – rule-based fallback and sample stories"} className={`px-2 py-0.5 rounded-full border ${ok ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-amber-300 bg-amber-50 text-amber-800"}`}>
      {ok ? "model ready" : "key not set · keyless mode"}
    </span>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white shadow-sm border border-stone-200/70 p-4 ${className}`}>{children}</div>;
}

export function Big({ children, onClick, tone = "dark", disabled, className = "" }: { children: React.ReactNode; onClick?: () => void; tone?: "dark" | "accent" | "light" | "danger"; disabled?: boolean; className?: string }) {
  const t = tone === "accent" ? "bg-accent text-white" : tone === "light" ? "bg-stone-200 text-stone-900" : tone === "danger" ? "bg-red-600 text-white" : "bg-stone-900 text-white";
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${t} min-h-14 px-5 rounded-2xl text-lg font-semibold active:scale-[0.98] transition disabled:opacity-40 ${className}`}>
      {children}
    </button>
  );
}

export function Spoken({ text }: { text: string }) {
  return <p className="text-2xl leading-snug font-medium text-stone-900" aria-live="polite">{text}</p>;
}
