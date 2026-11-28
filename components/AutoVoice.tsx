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
  labels: { listening: string; thinking: string; speaking: string; tapToTalk: string; typeHint: string; send: string; noVoiceIn: string };
  onTap: () => void;
  onSubmit: (r: SpeechResult) => void;
  disabled?: boolean;
};

// The hands-free panel: shows whether the screen is speaking, listening or thinking, and still
// takes a tap (listen now) or typed text (Wispr Flow) so nobody is stuck.
export function AutoVoice({ state, speaking, armed, interim, level, canListen, labels, onTap, onSubmit, disabled }: Props) {
  const [typed, setTyped] = useState("");
  const submitTyped = () => { const t = typed.trim(); if (!t) return; setTyped(""); onSubmit({ text: t, confidence: null, audio: null }); };
  const listening = state === "listening", thinking = state === "thinking";
  const tone = speaking ? "bg-amber-100 text-stone-900" : listening ? "listening bg-accent text-white" : thinking ? "bg-stone-700 text-white" : "bg-stone-900 text-white";
  const text = speaking ? labels.speaking : listening ? labels.listening : thinking ? labels.thinking : labels.tapToTalk;
  return (
    <div className="flex flex-col items-stretch gap-3 w-full">
      {canListen ? (
        <button
          type="button"
          onClick={onTap}
          disabled={disabled || !armed}
          aria-live="polite"
          className={`hold-btn ${tone} h-28 rounded-2xl font-semibold w-full flex flex-col items-center justify-center gap-1 transition disabled:opacity-60`}
        >
          <span className="flex items-center gap-3 text-2xl">
            {speaking ? <span aria-hidden="true">🔊</span> : <MicIcon className="w-8 h-8" />}
            {text}
          </span>
          {listening && (
            <span className="block h-1.5 w-40 rounded-full bg-white/30 overflow-hidden" aria-hidden="true">
              <span className="block h-full bg-white transition-[width] duration-75" style={{ width: `${Math.round(Math.max(level, 0.05) * 100)}%` }} />
            </span>
          )}
        </button>
      ) : (
        <p className="text-sm text-stone-600">{labels.noVoiceIn}</p>
      )}
      {listening && interim && <p className="text-center text-stone-600 min-h-6" aria-live="polite">{interim}</p>}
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
