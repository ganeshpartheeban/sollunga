"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/types";

// One listener, two engines, two modes.
//   engine "browser": the browser's own recognition (Chrome, Edge, Android Chrome), 12 Indian languages.
//   engine "server":  the microphone is recorded and sent to /api/stt (Sarvam Saaras, all 23 languages,
//                     Indian accents, Hinglish/Tanglish kept as spoken). Needs SARVAM_API_KEY on the server.
//   mode "hold":  listens while the button is held.
//   mode "auto":  listens until the patient stops talking (the recogniser's own end-of-speech, or a small
//                 energy-based detector on the recorded path), so the screen can run hands-free.
// Never always-on by accident: a session ends on silence, on abort, or on the maximum length.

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
const hasMic = () => typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function";

export type SpeechResult = { text: string; confidence: number | null; audio: string | null; language?: Lang | null };
export type SpeechError = "language-not-supported" | "not-allowed" | "audio-capture" | "no-recognizer" | null;
export type ListenMode = "auto" | "hold";
export type ListenerConfig = { lang: Lang | "unknown"; locale: string; serverStt: boolean; voiceIn: boolean };
export type ListenState = "idle" | "listening" | "thinking";
type Finish = (r: SpeechResult | null) => void;
type Session = { stop: () => void; abort: () => void };

const toDataUrl = (blob: Blob) => new Promise<string | null>((resolve) => {
  if (!blob.size || blob.size > 1_500_000) return resolve(null);
  const fr = new FileReader();
  fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : null);
  fr.onerror = () => resolve(null);
  fr.readAsDataURL(blob);
});

function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m));
}

/** Small energy-based end-of-speech detector for the recorded path. */
function startVad(stream: MediaStream, o: {
  onSpeechStart: () => void; onSpeechEnd: () => void; onNoSpeech: () => void; onLevel: (v: number) => void;
  noSpeechMs: number; maxMs: number; silenceMs: number;
}) {
  const ctx = new AudioContext();
  void ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  const buf = new Uint8Array(an.fftSize);
  const t0 = Date.now();
  const noise: number[] = [];
  let threshold = 0.03, speaking = false, lastVoice = 0, closed = false;
  const stop = () => {
    if (closed) return;
    closed = true;
    clearInterval(tick);
    try { src.disconnect(); } catch { /* ignore */ }
    ctx.close().catch(() => {});
  };
  const tick = setInterval(() => {
    an.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) { const x = (buf[i] - 128) / 128; sum += x * x; }
    const rms = Math.sqrt(sum / buf.length);
    o.onLevel(Math.min(1, rms * 8));
    const now = Date.now();
    // Hard cap first: steady noise above the threshold must not record for ever.
    if (now - t0 > o.maxMs) { stop(); if (speaking) o.onSpeechEnd(); else o.onNoSpeech(); return; }
    if (now - t0 < 400) {
      noise.push(rms);
      // Second-quietest frame times three, clamped: a patient who starts at once must not raise the bar above their own voice.
      if (noise.length === 8) { noise.sort((a, b) => a - b); threshold = Math.min(0.08, Math.max(0.025, noise[1] * 3)); }
      return;
    }
    if (rms > threshold) { if (!speaking) { speaking = true; o.onSpeechStart(); } lastVoice = now; return; }
    if (speaking && now - lastVoice > o.silenceMs) { stop(); o.onSpeechEnd(); return; }
    if (!speaking && now - t0 > o.noSpeechMs) { stop(); o.onNoSpeech(); }
  }, 50);
  return { stop };
}

export function useListener(cfg: ListenerConfig) {
  const [state, setState] = useState<ListenState>("idle");
  const [interim, setInterim] = useState("");
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<SpeechError>(null);
  const [supported, setSupported] = useState(false);
  const cfgRef = useRef(cfg);
  useEffect(() => { cfgRef.current = cfg; });
  const session = useRef<Session | null>(null);
  const sessionId = useRef(0);
  const stream = useRef<MediaStream | null>(null);
  useEffect(() => {
    // The browser recogniser is the keyless engine; a bare microphone only helps on the server path.
    const t = setTimeout(() => setSupported(Boolean(getSR()) || (cfg.serverStt && hasMic())), 0);
    return () => clearTimeout(t);
  }, [cfg.serverStt]);

  const getStream = useCallback(async () => {
    if (stream.current?.active) return stream.current;
    if (!hasMic()) throw new Error("no microphone api (insecure origin?)");
    stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    return stream.current;
  }, []);

  /** Ask for the microphone once; needs a user gesture the first time. */
  const arm = useCallback(async () => {
    try {
      const s = await getStream();
      // The browser recogniser captures on its own and an open stream can starve it on Android,
      // so after permission is granted the stream is only kept for the server (recorded) path.
      if (!cfgRef.current.serverStt) { s.getTracks().forEach((t) => t.stop()); stream.current = null; }
      setError(null);
      return true;
    } catch { setError("not-allowed"); return false; }
  }, [getStream]);

  const clearError = useCallback(() => setError(null), []);

  const listen = useCallback((mode: ListenMode, opts: { record?: boolean; maxMs?: number; noSpeechMs?: number } = {}): Promise<SpeechResult | null> => {
    session.current?.abort();
    const c = cfgRef.current;
    const Ctor = getSR();
    if (!c.serverStt && (!Ctor || !c.voiceIn)) { setError(!Ctor ? "no-recognizer" : "language-not-supported"); return Promise.resolve(null); }
    setInterim(""); setLevel(0); setState("listening");
    const mine = ++sessionId.current;
    return new Promise((resolve) => {
      let settled = false;
      const finish: Finish = (r) => {
        if (settled) return;
        settled = true;
        // Only the live session may reset the shared state; an older one finishing late must not.
        if (sessionId.current === mine) { session.current = null; setState("idle"); setInterim(""); setLevel(0); }
        resolve(r);
      };

      if (c.serverStt) {
        // ---- recorded path → /api/stt
        let aborted = false, hadSpeech = mode === "hold";
        let stopRec = () => {};
        let vad: { stop: () => void } | null = null;
        // Registered before the microphone opens, so an abort during getUserMedia is not lost.
        session.current = { stop: () => stopRec(), abort: () => { aborted = true; vad?.stop(); stopRec(); finish(null); } };
        getStream().then((s) => {
          if (aborted) return;
          const mime = pickMime();
          let mr: MediaRecorder;
          try { mr = new MediaRecorder(s, mime ? { mimeType: mime } : undefined); } catch { setError("audio-capture"); return finish(null); }
          const chunks: Blob[] = [];
          mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
          stopRec = () => { try { if (mr.state === "recording") mr.stop(); } catch { /* ignore */ } };
          vad = mode === "auto" ? startVad(s, {
            onSpeechStart: () => { hadSpeech = true; },
            onSpeechEnd: () => stopRec(), onNoSpeech: () => stopRec(), onLevel: setLevel,
            noSpeechMs: opts.noSpeechMs ?? 7000, maxMs: opts.maxMs ?? 25000, silenceMs: 1200,
          }) : null;
          mr.onstop = async () => {
            vad?.stop();
            if (aborted) return finish(null);
            if (!hadSpeech || !chunks.length) return finish(null);
            setState("thinking");
            const blob = new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" });
            const ext = /mp4/.test(blob.type) ? "m4a" : /ogg/.test(blob.type) ? "ogg" : "webm";
            const fd = new FormData();
            fd.append("file", blob, `speech.${ext}`);
            fd.append("lang", String(c.lang));
            try {
              const res = await fetch("/api/stt", { method: "POST", body: fd });
              if (!res.ok) throw new Error(String(res.status));
              const j = (await res.json()) as { text?: string; confidence?: number | null; language?: Lang | null };
              finish({ text: (j.text ?? "").trim(), confidence: j.confidence ?? null, audio: opts.record ? await toDataUrl(blob) : null, language: j.language ?? null });
            } catch { finish(null); }
          };
          mr.start(250);
        }).catch(() => { setError("not-allowed"); finish(null); });
        return;
      }

      // ---- browser recognition path
      const r = new Ctor!();
      r.lang = c.locale;
      r.interimResults = true;
      r.continuous = mode === "hold";
      r.maxAlternatives = 1;
      let finalText = "", errored: string | null = null;
      const confs: number[] = [];
      r.onresult = (e) => {
        let interimStr = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i], alt = res[0];
          if (res.isFinal) { finalText += (finalText ? " " : "") + alt.transcript.trim(); confs.push(alt.confidence); }
          else interimStr += alt.transcript;
        }
        setInterim(interimStr);
      };
      r.onerror = (e) => {
        errored = e.error;
        if (e.error === "language-not-supported" || e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
          setError(e.error === "service-not-allowed" ? "not-allowed" : e.error);
        }
      };
      // Optional raw recording so the doctor can replay exactly what was said.
      let rec: { stop: () => Promise<string | null>; discard: () => void } | null = null;
      let discarded = false;
      const recReady = opts.record && hasMic() && typeof MediaRecorder !== "undefined"
        ? getStream().then((s) => {
          if (discarded) return;
          const mr = new MediaRecorder(s);
          const chunks: Blob[] = [];
          mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
          const done = new Promise<string | null>((res) => { mr.onstop = () => res(toDataUrl(new Blob(chunks, { type: mr.mimeType || "audio/webm" }))); });
          mr.start();
          rec = { stop: () => { try { mr.stop(); } catch { /* ignore */ } return done; }, discard: () => { try { mr.stop(); } catch { /* ignore */ } } };
        }).catch(() => { /* no recording, still listen */ })
        : Promise.resolve();
      r.onend = async () => {
        await recReady;
        const audio = rec && !discarded ? await rec.stop() : null;
        if (!finalText && errored && errored !== "no-speech" && errored !== "aborted") return finish(null);
        const cs = confs.filter((x) => x > 0);
        finish({ text: finalText.trim(), confidence: cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : null, audio });
      };
      session.current = {
        stop: () => { try { r.stop(); } catch { /* ignore */ } },
        abort: () => { try { r.abort(); } catch { /* ignore */ } discarded = true; rec?.discard(); finish(null); },
      };
      try { r.start(); } catch { finish(null); }
    });
  }, [getStream]);

  const stop = useCallback(() => session.current?.stop(), []);
  const abort = useCallback(() => session.current?.abort(), []);
  useEffect(() => () => { session.current?.abort(); stream.current?.getTracks().forEach((t) => t.stop()); }, []);

  return { state, interim, level, error, supported, arm, clearError, listen, stop, abort };
}

export function wordCount(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}
