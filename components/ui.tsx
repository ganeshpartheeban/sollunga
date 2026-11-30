"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/types";

type ShellProps = { title: string; screen?: string; children: React.ReactNode; wide?: boolean; brand?: string; kiosk?: boolean };

// Page frame. In kiosk mode the brand is not a link and the mode pill is hidden, so a patient on
// the reception tablet cannot wander into the staff screens.
export function Shell({ title, screen, children, wide, brand, kiosk }: ShellProps) {
  const name = (
    <>
      {brand ?? "Sollunga"} <span className="text-stone-400 font-normal">·</span> <span className="text-stone-600 font-normal">{title}</span>
    </>
  );
  return (
    <div className="flex-1 flex flex-col">
      <header className="flex items-center justify-between px-4 py-3 border-b border-stone-200/70 bg-white/60 backdrop-blur sticky top-0 z-10">
        {kiosk ? <span className="font-semibold tracking-tight text-stone-900">{name}</span> : <Link href="/" className="font-semibold tracking-tight text-stone-900">{name}</Link>}
        <div className="flex items-center gap-3 text-xs text-stone-600">
          {screen && <span className="hidden sm:inline uppercase tracking-wider">{screen}</span>}
          {!kiosk && <StatusPill />}
        </div>
      </header>
      <main id="main" className={`flex-1 w-full mx-auto px-4 py-4 ${wide ? "max-w-6xl" : "max-w-xl"}`}>
        <h1 className="sr-only">{title}</h1>
        {children}
      </main>
    </div>
  );
}

export type Status = { llm: string; llmFast: string; llmStrong: string; tts: "sarvam" | "google-cloud" | "google-free"; stt: "sarvam" | "browser"; mode: "full" | "keyless"; languages: number; voiceIn: string[]; voiceOut: string[]; topLangs: Lang[]; publicUrl: string | null };

let statusOnce: Promise<Status | null> | null = null;
/** One fetch of /api/status per page, shared by every component that asks. */
export function useStatus() {
  const [s, setS] = useState<Status | null>(null);
  useEffect(() => {
    statusOnce ??= fetch("/api/status").then((r) => (r.ok ? (r.json() as Promise<Status>) : null)).catch(() => null);
    let live = true;
    statusOnce.then((v) => { if (live) setS(v); });
    return () => { live = false; };
  }, []);
  return s;
}

export function StatusPill() {
  const s = useStatus();
  if (!s) return null;
  const ok = s.mode === "full";
  return (
    <span title={ok ? `Language model: ${s.llmFast} / ${s.llmStrong}` : "ANTHROPIC_API_KEY not set: rule-based intake and sample stories. Every screen still works."} className={`px-2 py-0.5 rounded-full border ${ok ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-amber-300 bg-amber-50 text-amber-900"}`}>
      {ok ? "model ready" : "demo mode · no API key"}
    </span>
  );
}

/** Shown on staff screens when the poll fails, so a stale board never looks live. */
export function Freshness({ error, updatedAt }: { error: string | null; updatedAt: number | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (error === "offline") {
    const ago = updatedAt && now ? Math.round((now - updatedAt) / 1000) : null;
    return (
      <div role="alert" className="mb-3 rounded-xl bg-red-700 text-white px-4 py-2 text-sm font-medium">
        Offline: cannot reach the server{ago !== null ? `, showing the board from ${ago}s ago` : ""}. Check the wifi.
      </div>
    );
  }
  return null;
}

export function Loading({ what = "queue" }: { what?: string }) {
  return <p role="status" className="text-stone-600">Loading the {what}…</p>;
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white shadow-sm border border-stone-200/70 p-4 ${className}`}>{children}</div>;
}

export function Big({ children, onClick, tone = "dark", disabled, className = "", ariaLabel }: { children: React.ReactNode; onClick?: () => void; tone?: "dark" | "accent" | "light" | "danger" | "ok"; disabled?: boolean; className?: string; ariaLabel?: string }) {
  const t = tone === "accent" ? "bg-accent text-white" : tone === "light" ? "bg-stone-200 text-stone-900" : tone === "danger" ? "bg-red-700 text-white" : tone === "ok" ? "bg-emerald-700 text-white" : "bg-stone-900 text-white";
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={ariaLabel} className={`${t} min-h-14 px-5 rounded-2xl text-lg font-semibold active:scale-[0.98] transition disabled:opacity-40 ${className}`}>
      {children}
    </button>
  );
}

export function Spoken({ text }: { text: string }) {
  return <p className="text-2xl leading-snug font-medium text-stone-900">{text}</p>;
}
