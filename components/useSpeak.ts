"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Spoken feedback for the patient: server TTS first (works for Tamil on any device),
// the browser's own voice as a fallback, silence as the last resort. Never throws.
export function useSpeak(ttsLang: string) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const seq = useRef(0);

  const stop = useCallback(() => {
    seq.current++;
    if (audio.current) { audio.current.pause(); audio.current.src = ""; }
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string, opts: { slow?: boolean } = {}) => {
    if (!text?.trim()) return Promise.resolve();
    stop();
    const my = ++seq.current;
    setSpeaking(true);
    return new Promise<void>((resolve) => {
      const done = () => { if (seq.current === my) setSpeaking(false); resolve(); };
      const el = audio.current ?? (audio.current = new Audio());
      el.onended = done;
      el.onerror = () => {
        // browser voice fallback
        if (typeof speechSynthesis === "undefined") return done();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = ttsLang === "ta" ? "ta-IN" : ttsLang === "hi" ? "hi-IN" : "en-IN";
        u.rate = opts.slow ? 0.75 : 0.95;
        u.onend = done; u.onerror = done;
        const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(ttsLang));
        if (voice) u.voice = voice; else if (ttsLang !== "en") return done();
        speechSynthesis.speak(u);
      };
      el.src = `/api/tts?lang=${ttsLang}&slow=${opts.slow ? 1 : 0}&text=${encodeURIComponent(text)}`;
      el.play().catch(() => el.onerror && el.onerror(new Event("error")));
    });
  }, [ttsLang, stop]);

  useEffect(() => stop, [stop]);
  return { speak, stop, speaking };
}
