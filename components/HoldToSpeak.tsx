"use client";
import { useState } from "react";
import { useHoldToSpeak, type SpeechResult } from "./useSpeech";

type Props = {
  locale: string;
  labels: { hold: string; listening: string; typeHint: string; send: string; noSpeech: string; noVoiceIn?: string };
  onSubmit: (r: SpeechResult) => void;
  /** The browser is known to listen in this language. False shows the text box with a note instead of the mic. */
  voiceIn?: boolean;
  record?: boolean;
  size?: "lg" | "md";
  disabled?: boolean;
  placeholder?: string;
};

// One control, two inputs: hold the button and talk, or put the cursor in the box and let
// Wispr Flow (or any keyboard) type. Both end in the same onSubmit.
export function HoldToSpeak({ locale, labels, onSubmit, voiceIn = true, record = false, size = "lg", disabled, placeholder }: Props) {
  const { supported, listening, interim, error, start, stop } = useHoldToSpeak(locale, onSubmit, record);
  const [typed, setTyped] = useState("");
  const big = size === "lg";
  const langUnsupported = !voiceIn || error === "language-not-supported";
  const micBlocked = error === "not-allowed" || error === "audio-capture";

  const submitTyped = () => {
    const t = typed.trim();
    if (!t) return;
    setTyped("");
    onSubmit({ text: t, confidence: null, audio: null });
  };

  return (
    <div className="flex flex-col items-stretch gap-3 w-full">
      {supported && !langUnsupported && !micBlocked ? (
        <button
          type="button"
          disabled={disabled}
          aria-pressed={listening}
          aria-label={labels.hold}
          className={`hold-btn ${listening ? "listening bg-accent text-white" : "bg-stone-900 text-white"} ${big ? "h-28 text-2xl" : "h-14 text-base"} rounded-2xl font-semibold w-full flex items-center justify-center gap-3 active:scale-[0.98] transition disabled:opacity-40`}
          onPointerDown={(e) => { e.preventDefault(); if (!disabled) start(); }}
          onPointerUp={stop}
          onPointerCancel={stop}
          onPointerLeave={() => listening && stop()}
          onKeyDown={(e) => { if (e.key === " " && !listening) { e.preventDefault(); start(); } }}
          onKeyUp={(e) => { if (e.key === " ") { e.preventDefault(); stop(); } }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <MicIcon className={big ? "w-8 h-8" : "w-5 h-5"} />
          {listening ? labels.listening : labels.hold}
        </button>
      ) : (
        <p className="text-sm text-stone-600">{langUnsupported && labels.noVoiceIn ? labels.noVoiceIn : labels.noSpeech}</p>
      )}
      {listening && interim && <p className="text-center text-stone-600 min-h-6" aria-live="polite">{interim}</p>}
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
            className="w-full rounded-xl border border-stone-300 bg-white/80 px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </label>
        <button type="button" onClick={submitTyped} disabled={disabled || !typed.trim()} className="h-11 px-4 rounded-xl bg-stone-200 text-stone-900 font-medium disabled:opacity-40">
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
