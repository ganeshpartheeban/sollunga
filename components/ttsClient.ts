"use client";
import type { Lang } from "@/lib/types";

// Fetches spoken audio with a POST, so the sentence never appears in a URL, a proxy log or the
// browser history. Returns an object URL to play, or null when the server has no voice for
// this language (the caller then tries the browser's own voice).
export async function fetchSpeech(text: string, lang: Lang, slow = false): Promise<string | null> {
  try {
    const r = await fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, lang, slow }) });
    if (!r.ok) return null;
    const blob = await r.blob();
    if (!blob.size) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
