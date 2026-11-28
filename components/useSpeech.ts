"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Hold-to-speak on top of the browser's speech recognition (Chrome, Edge, Android Chrome).
// Never always-on: it listens only while the button is held. Optionally records the raw
// audio so the doctor can replay exactly what the patient said.

type SR = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: SpeechResultEvent) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
};
type SpeechResultEvent = { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> };

function getSR(): (new () => SR) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type SpeechResult = { text: string; confidence: number | null; audio: string | null };
// Errors worth telling the patient about; everything else just ends the session.
export type SpeechError = "language-not-supported" | "not-allowed" | "audio-capture" | null;

export function useHoldToSpeak(locale: string, onFinal: (r: SpeechResult) => void, record = false) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<SpeechError>(null);
  const rec = useRef<SR | null>(null);
  const finalText = useRef("");
  const confidences = useRef<number[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);
  const audioDone = useRef<Promise<string | null>>(Promise.resolve(null));
  const cb = useRef(onFinal);
  useEffect(() => { cb.current = onFinal; });
  useEffect(() => { const ok = Boolean(getSR()); const t = setTimeout(() => setSupported(ok), 0); return () => clearTimeout(t); }, []);

  const start = useCallback(async () => {
    const Ctor = getSR();
    if (!Ctor || listening) return;
    finalText.current = "";
    confidences.current = [];
    setInterim("");
    const r = new Ctor();
    r.lang = locale;
    r.interimResults = true;
    r.continuous = true;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      let interimStr = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const alt = res[0];
        if (res.isFinal) { finalText.current += (finalText.current ? " " : "") + alt.transcript.trim(); confidences.current.push(alt.confidence); }
        else interimStr += alt.transcript;
      }
      setInterim(interimStr);
    };
    r.onerror = (e) => {
      // 'no-speech' and friends just end the session; onend delivers whatever we have.
      if (e.error === "language-not-supported" || e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
        setError(e.error === "service-not-allowed" ? "not-allowed" : e.error);
      }
    };
    r.onend = async () => {
      setListening(false);
      setInterim("");
      const audio = await audioDone.current;
      const cs = confidences.current.filter((c) => c > 0);
      const confidence = cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : null;
      cb.current({ text: finalText.current.trim(), confidence, audio });
      rec.current = null;
    };
    rec.current = r;
    if (record && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        audioDone.current = new Promise((resolve) => {
          mr.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
            if (!blob.size || blob.size > 1_500_000) return resolve(null);
            const fr = new FileReader();
            fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : null);
            fr.onerror = () => resolve(null);
            fr.readAsDataURL(blob);
          };
        });
        mr.start();
        recorder.current = mr;
      } catch { audioDone.current = Promise.resolve(null); }
    } else {
      audioDone.current = Promise.resolve(null);
    }
    try { r.start(); setListening(true); } catch { setListening(false); }
  }, [locale, listening, record]);

  const stop = useCallback(() => {
    try { if (recorder.current?.state === "recording") recorder.current.stop(); } catch { /* ignore */ }
    recorder.current = null;
    try { rec.current?.stop(); } catch { /* ignore */ }
  }, []);

  useEffect(() => () => { try { rec.current?.abort(); } catch { /* ignore */ } }, []);

  return { supported, listening, interim, error, start, stop };
}

export function wordCount(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}
