import { langMeta } from "./langs";
import type { Lang } from "./types";

// Server-side speech recognition: Sarvam Saaras v4 when SARVAM_API_KEY is set. It covers all
// 22 scheduled languages and English, is trained on Indian accents, and its "codemix" mode
// keeps English words in English and Indic words in their script ("मेरा phone number है…"),
// which is exactly how Hinglish and Tanglish are spoken. Without the key the browser's own
// recognition is used (12 languages).

export type SttProvider = "sarvam" | "browser";
export const sttProvider = (): SttProvider => (process.env.SARVAM_API_KEY ? "sarvam" : "browser");

export type Transcript = { text: string; language: string | null; confidence: number | null };

export async function transcribe(file: Blob, lang: Lang | "unknown", filename = "speech.webm"): Promise<Transcript> {
  const fd = new FormData();
  fd.append("file", file, filename);
  fd.append("model", process.env.SARVAM_STT_MODEL || "saaras:v4");
  fd.append("mode", "codemix");
  fd.append("language_code", lang === "unknown" ? "unknown" : langMeta(lang).sarvam);
  const r = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY! },
    body: fd,
  });
  if (!r.ok) throw new Error(`sarvam stt ${r.status}`);
  const j = (await r.json()) as { transcript?: string; language_code?: string | null; language_probability?: number | null };
  return { text: (j.transcript ?? "").trim(), language: j.language_code ?? null, confidence: j.language_probability ?? null };
}
