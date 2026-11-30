"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { langMeta } from "@/lib/langs";
import type { Lang } from "@/lib/types";
import { fetchSpeech } from "./ttsClient";

// Spoken feedback for the patient: server TTS first (Sarvam, Google Cloud or the free Google
// voice, whichever the server has), the browser's own voice as a fallback, silence as the last
// resort. Never throws and never hangs: an interrupted speak() resolves at once, the fallback
// runs at most once per sentence, and a watchdog ends a sentence the engine forgot to end.
// `unavailable` turns true when neither path can speak the default language on this device, so
// the screen can say so and staff can read the text out.
// `unlock()` must run inside a tap: iOS and some Android browsers only let audio play after a
// gesture has started playback on the element once.

// A 0.1 s silent WAV, enough to open the audio element inside the first tap.
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

export function useSpeak(defaultLang: Lang) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = useRef<string | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const utter = useRef<SpeechSynthesisUtterance | null>(null);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const seq = useRef(0);

  const el = () => audio.current ?? (audio.current = new Audio());
  const release = useCallback(() => { if (url.current) { URL.revokeObjectURL(url.current); url.current = null; } }, []);
  const clearWatchdog = useCallback(() => { if (watchdog.current) { clearTimeout(watchdog.current); watchdog.current = null; } }, []);

  // Voices load late on Chrome; asking early and listening for the change keeps the fallback honest.
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const prime = () => { try { speechSynthesis.getVoices(); } catch { /* ignore */ } };
    prime();
    speechSynthesis.addEventListener?.("voiceschanged", prime);
    return () => speechSynthesis.removeEventListener?.("voiceschanged", prime);
  }, []);

  const stop = useCallback(() => {
    seq.current++;
    if (audio.current) { audio.current.pause(); audio.current.removeAttribute("src"); audio.current.load(); }
    release();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    utter.current = null;
    clearWatchdog();
    setSpeaking(false);
    // Whoever was awaiting the interrupted sentence continues now instead of waiting for ever.
    const p = pending.current; pending.current = null; p?.();
  }, [release, clearWatchdog]);

  const unlock = useCallback(() => {
    try { const a = el(); a.src = SILENCE; void a.play().catch(() => {}); } catch { /* ignore */ }
    if (typeof speechSynthesis !== "undefined") {
      try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch { /* ignore */ }
    }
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
      let finished = false, fell = false;
      const done = () => {
        if (finished) return;
        finished = true;
        if (seq.current === my) { setSpeaking(false); release(); clearWatchdog(); pending.current = null; utter.current = null; }
        resolve();
      };
      pending.current = done;
      const browserVoice = () => {
        if (fell || seq.current !== my) return done();
        fell = true;
        if (typeof speechSynthesis === "undefined") { if (isDefault) setUnavailable(true); return done(); }
        const base = meta.bcp47.split("-")[0].toLowerCase();
        const voices = speechSynthesis.getVoices();
        const voice = voices.find((v) => v.lang.toLowerCase().replace("_", "-").split("-")[0] === base);
        // With an empty list the engine may still have a voice; only a loaded list that lacks the language is a no.
        if (!voice && voices.length && lang !== "en") { if (isDefault) setUnavailable(true); return done(); }
        const u = new SpeechSynthesisUtterance(text);
        utter.current = u; // keep a reference: Chrome drops onend on a collected utterance
        u.lang = meta.bcp47;
        u.rate = opts.slow ? 0.75 : 0.95;
        if (voice) u.voice = voice;
        u.onstart = () => { if (isDefault) setUnavailable(false); };
        u.onend = done; u.onerror = done;
        watchdog.current = setTimeout(done, 4000 + text.length * 90);
        speechSynthesis.speak(u);
      };
      fetchSpeech(text, lang, opts.slow).then((src) => {
        if (seq.current !== my) { if (src) URL.revokeObjectURL(src); return done(); }
        if (!src) return browserVoice();
        const a = el();
        release();
        url.current = src;
        a.onended = done;
        a.onplaying = () => { if (isDefault) setUnavailable(false); };
        a.onerror = () => browserVoice();
        a.src = src;
        watchdog.current = setTimeout(done, 15000 + text.length * 120);
        a.play().catch((e: unknown) => { if ((e as { name?: string } | null)?.name !== "AbortError") browserVoice(); });
      });
    });
  }, [defaultLang, stop, release, clearWatchdog]);

  useEffect(() => stop, [stop]);
  return { speak, stop, unlock, speaking, unavailable };
}
