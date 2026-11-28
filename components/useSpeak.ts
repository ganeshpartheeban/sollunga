"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { langMeta } from "@/lib/langs";
import type { Lang } from "@/lib/types";

// Spoken feedback for the patient: server TTS first (Sarvam, Google Cloud or the free Google
// voice, whichever the server has), the browser's own voice as a fallback, silence as the last
// resort. Never throws. `unavailable` turns true when neither path can speak the default
// language on this device, so the screen can say so and staff can read the text out.
export function useSpeak(defaultLang: Lang) {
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

  const speak = useCallback((text: string, opts: { slow?: boolean; lang?: Lang } = {}) => {
    if (!text?.trim()) return Promise.resolve();
    const lang = opts.lang ?? defaultLang;
    const meta = langMeta(lang);
    const isDefault = lang === defaultLang;
    stop();
    const my = ++seq.current;
    setSpeaking(true);
    return new Promise<void>((resolve) => {
      const done = () => { if (seq.current === my) setSpeaking(false); resolve(); };
      const el = audio.current ?? (audio.current = new Audio());
      el.onended = done;
      el.onplaying = () => { if (isDefault) setUnavailable(false); };
      el.onerror = () => {
        if (seq.current !== my) return resolve();
        // browser voice fallback
        if (typeof speechSynthesis === "undefined") { if (isDefault) setUnavailable(true); return done(); }
        const base = meta.bcp47.split("-")[0].toLowerCase();
        const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().replace("_", "-").split("-")[0] === base);
        if (!voice && lang !== "en") { if (isDefault) setUnavailable(true); return done(); }
        const u = new SpeechSynthesisUtterance(text);
        u.lang = meta.bcp47;
        u.rate = opts.slow ? 0.75 : 0.95;
        if (voice) u.voice = voice;
        u.onstart = () => { if (isDefault) setUnavailable(false); };
        u.onend = done; u.onerror = done;
        speechSynthesis.speak(u);
      };
      el.src = `/api/tts?lang=${lang}&slow=${opts.slow ? 1 : 0}&text=${encodeURIComponent(text)}`;
      el.play().catch(() => el.onerror && el.onerror(new Event("error")));
    });
  }, [defaultLang, stop]);

  useEffect(() => stop, [stop]);
  return { speak, stop, speaking, unavailable };
}
