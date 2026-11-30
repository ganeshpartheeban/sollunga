"use client";
import { useState } from "react";
import { MicIcon } from "./HoldToSpeak";
import type { ListenState, SpeechResult } from "./useSpeech";

type Props = {
  state: ListenState;
  speaking: boolean;
  armed: boolean;
  interim: string;
  level: number;
  canListen: boolean;
  labels: { listening: string; thinking: string; speaking: string; tapToTalk: string; typeHint: string; send: string; noVoiceIn: string; tryAgain?: string };
  onTap: () => void;
  onRetry?: () => void;
  onSubmit: (r: SpeechResult) => void;
  disabled?: boolean;
};

// The hands-free panel: shows whether the screen is speaking, listening or thinking, and still
// takes a tap (listen now) or typed text (Wispr Flow) so nobody is stuck. Each state has its
// own icon and colour, and a hidden status line for screen readers.
export function AutoVoice({ state, speaking, interim, level, canListen, labels, onTap, onRetry, onSubmit, disabled }: Props) {
  const [typed, setTyped] = useState("");
  const submitTyped = () => { const t = typed.trim(); if (!t) return; setTyped(""); onSubmit({ text: t, confidence: null, audio: null }); };
  const listening = state === "listening", thinking = state === "thinking";
  const tone = speaking
    ? "bg-amber-100 text-stone-900 border-4 border-amber-300"
    : listening ? "listening bg-accent text-white border-4 border-white"
    : thinking ? "bg-stone-700 text-white border-4 border-stone-700"
    : "bg-stone-900 text-white border-4 border-stone-900";
  const text = speaking ? labels.speaking : listening ? labels.listening : thinking ? labels.thinking : labels.tapToTalk;
  return (
    <div className="flex flex-col items-stretch gap-3 w-full">
      <p role="status" aria-live="polite" className="sr-only">{text}</p>
      {canListen ? (
        <button
          type="button"
          onClick={onTap}
          disabled={disabled}
          aria-busy={thinking}
          className={`hold-btn ${tone} h-28 rounded-2xl font-semibold w-full flex flex-col items-center justify-center gap-1 transition disabled:opacity-60`}
        >
          <span className="flex items-center gap-3 text-2xl">
            {speaking ? <span aria-hidden="true">🔊</span> : thinking ? <span aria-hidden="true">⏳</span> : <MicIcon className="w-8 h-8" />}
            {text}
          </span>
          {listening && (
            <span className="block h-2 w-40 rounded-full bg-white/30 overflow-hidden" aria-hidden="true">
              <span className="block h-full bg-white transition-[width] duration-75" style={{ width: `${Math.round(Math.max(level, 0.05) * 100)}%` }} />
            </span>
          )}
        </button>
      ) : (
        <div className="rounded-2xl border border-stone-300 bg-white p-4 flex flex-col gap-3">
          <p className="text-xl text-stone-800 flex items-start gap-3"><span aria-hidden="true" className="text-3xl">🎤</span>{labels.noVoiceIn}</p>
          {onRetry && <button type="button" onClick={onRetry} className="self-start min-h-12 px-5 rounded-xl bg-stone-900 text-white font-semibold">{labels.tryAgain ?? "Try again"}</button>}
        </div>
      )}
      {listening && interim && <p className="text-center text-stone-700 min-h-6" aria-live="polite" aria-atomic="false">{interim}</p>}
      <div className="flex gap-2 items-end">
        <label className="flex-1">
          <span className="sr-only">{labels.typeHint}</span>
          <textarea
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submitTyped(); } }}
            placeholder={labels.typeHint}
            rows={1}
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
