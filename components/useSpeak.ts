"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { langMeta } from "@/lib/langs";
import type { Lang } from "@/lib/types";

// Spoken feedback for the patient: server TTS first (works for twelve languages on any
// device), the browser's own voice as a fallback, silence as the last resort. Never throws.
// `unavailable` turns true when neither path can speak this language on this device, so
// the screen can say so and staff can read the text out.
export function useSpeak(lang: Lang) {
  const meta = langMeta(lang);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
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
      el.onplaying = () => setUnavailable(false);
      el.onerror = () => {
        // browser voice fallback
        if (typeof speechSynthesis === "undefined") { setUnavailable(true); return done(); }
        const base = meta.bcp47.split("-")[0].toLowerCase();
        const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().replace("_", "-").split("-")[0] === base);
        if (!voice && lang !== "en") { setUnavailable(true); return done(); }
        const u = new SpeechSynthesisUtterance(text);
        u.lang = meta.bcp47;
        u.rate = opts.slow ? 0.75 : 0.95;
        if (voice) u.voice = voice;
        u.onstart = () => setUnavailable(false);
        u.onend = done; u.onerror = done;
        speechSynthesis.speak(u);
      };
      el.src = `/api/tts?lang=${lang}&slow=${opts.slow ? 1 : 0}&text=${encodeURIComponent(text)}`;
      el.play().catch(() => el.onerror && el.onerror(new Event("error")));
    });
  }, [lang, meta.bcp47, stop]);

  useEffect(() => stop, [stop]);
  return { speak, stop, speaking, unavailable };
}
