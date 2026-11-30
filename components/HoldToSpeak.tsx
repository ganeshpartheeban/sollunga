"use client";
import { useState } from "react";
import type { Lang } from "@/lib/types";
import { useListener, type SpeechResult } from "./useSpeech";

type Props = {
  lang?: Lang;
  locale: string;
  /** Record and send to /api/stt (Sarvam) instead of the browser's recogniser. */
  serverStt?: boolean;
  labels: { hold: string; listening: string; typeHint: string; send: string; noSpeech: string; noVoiceIn?: string; thinking?: string };
  onSubmit: (r: SpeechResult) => void;
  /** The browser is known to listen in this language. False shows the text box with a note instead of the mic. */
  voiceIn?: boolean;
  record?: boolean;
  size?: "lg" | "md";
  disabled?: boolean;
  placeholder?: string;
};

// One control, two inputs: hold the button and talk, or put the cursor in the box and let
// Wispr Flow (or any keyboard) type. Both end in the same onSubmit. The pointer is captured so a
// finger drifting off the button does not cut the sentence; Space or Enter held on a keyboard works too.
export function HoldToSpeak({ lang = "en", locale, serverStt = false, labels, onSubmit, voiceIn = true, record = false, size = "lg", disabled, placeholder }: Props) {
  const L = useListener({ lang, locale, serverStt, voiceIn });
  const [typed, setTyped] = useState("");
  const big = size === "lg";
  const listening = L.state === "listening", thinking = L.state === "thinking";
  const langUnsupported = !serverStt && (!voiceIn || L.error === "language-not-supported");
  const micBlocked = L.error === "not-allowed" || L.error === "audio-capture";
  const status = listening ? labels.listening : thinking ? (labels.thinking ?? "…") : labels.hold;

  const submitTyped = () => {
    const t = typed.trim();
    if (!t) return;
    setTyped("");
    onSubmit({ text: t, confidence: null, audio: null });
  };
  const start = () => { if (disabled || listening) return; L.listen("hold", { record }).then((r) => { if (r && r.text.trim()) onSubmit(r); }); };
  const holdKey = (e: React.KeyboardEvent) => e.key === " " || e.key === "Enter";

  return (
    <div className="flex flex-col items-stretch gap-3 w-full">
      <p role="status" aria-live="polite" className="sr-only">{status}</p>
      {L.supported && !langUnsupported && !micBlocked ? (
        <button
          type="button"
          disabled={disabled}
          aria-pressed={listening}
          aria-label={labels.hold}
          className={`hold-btn ${listening ? "listening bg-accent text-white" : "bg-stone-900 text-white"} ${big ? "h-28 text-2xl" : "h-14 text-base"} rounded-2xl font-semibold w-full flex items-center justify-center gap-3 active:scale-[0.98] transition disabled:opacity-40`}
          onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } start(); }}
          onPointerUp={L.stop}
          onPointerCancel={L.stop}
          onKeyDown={(e) => { if (holdKey(e) && !listening) { e.preventDefault(); start(); } }}
          onKeyUp={(e) => { if (holdKey(e)) { e.preventDefault(); L.stop(); } }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <MicIcon className={big ? "w-8 h-8" : "w-5 h-5"} />
          {status}
        </button>
      ) : (
        <p className="text-lg text-stone-800">{langUnsupported && labels.noVoiceIn ? labels.noVoiceIn : labels.noSpeech}</p>
      )}
      {listening && L.interim && <p className="text-center text-stone-700 min-h-6" aria-live="polite" aria-atomic="false">{L.interim}</p>}
      <div className="flex gap-2 items-end">
        <label className="flex-1">
          <span className="sr-only">{labels.typeHint}</span>
          <textarea
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submitTyped(); } }}
            placeholder={placeholder ?? labels.typeHint}
            rows={big ? 2 : 1}
            disabled={disabled}
            className="w-full rounded-xl border border-stone-300 bg-white/80 px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </label>
        <button type="button" onClick={submitTyped} disabled={disabled || !typed.trim()} className="min-h-12 px-5 rounded-xl bg-stone-200 text-stone-900 font-medium disabled:opacity-40">
          {labels.send}
        </button>
      </div>
    </div>
  );
}

export function MicIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path d="M12 17v4M8 21h8" />
    </svg>
  );
}
