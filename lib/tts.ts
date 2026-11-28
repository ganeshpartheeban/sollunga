import { getAllAudioBase64 } from "google-tts-api";
import { langMeta } from "./langs";
import type { Lang } from "./types";

// Spoken output for the patient, best available first:
//   1. Sarvam Bulbul (SARVAM_API_KEY) – natural Indian voices, reads code-mixed text, 11 languages
//   2. Google Cloud Text-to-Speech (GOOGLE_TTS_API_KEY) – 11 languages
//   3. the public Google Translate voice through google-tts-api – no key, 12 languages, robotic
// Languages with no server voice fall back to the browser's own voice, then to the text on
// screen (staff can read it).

const cache = new Map<string, Buffer>();
const MAX_CACHE = 200;

export type TtsProvider = "sarvam" | "google-cloud" | "google-free";
export function ttsProvider(): TtsProvider {
  if (process.env.SARVAM_API_KEY) return "sarvam";
  if (process.env.GOOGLE_TTS_API_KEY) return "google-cloud";
  return "google-free";
}

function providerFor(lang: Lang): TtsProvider | null {
  const m = langMeta(lang);
  if (process.env.SARVAM_API_KEY && m.sarvamTts) return "sarvam";
  if (process.env.GOOGLE_TTS_API_KEY && m.cloud) return "google-cloud";
  if (m.tts) return "google-free";
  return null;
}

/** Whether the server can produce audio for this language in the current configuration. */
export const canSpeak = (lang: Lang): boolean => providerFor(lang) !== null;

export async function synthesize(text: string, lang: Lang, slow = false): Promise<Buffer> {
  const m = langMeta(lang);
  const p = providerFor(lang);
  if (!p) throw new Error(`no voice for ${lang}`);
  const key = `${p}|${lang}|${slow ? 1 : 0}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;

  let buf: Buffer;
  if (p === "sarvam") {
    const r = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "content-type": "application/json", "api-subscription-key": process.env.SARVAM_API_KEY! },
      body: JSON.stringify({
        text: text.slice(0, 2500),
        language_code: m.sarvam,
        model: process.env.SARVAM_TTS_MODEL || "bulbul:v3",
        ...(process.env.SARVAM_TTS_SPEAKER ? { speaker: process.env.SARVAM_TTS_SPEAKER } : {}),
        pace: slow ? 0.8 : 1.0,
        output_audio_codec: "mp3",
        enable_preprocessing: true,
      }),
    });
    if (!r.ok) throw new Error(`sarvam tts ${r.status}`);
    const j = (await r.json()) as { audios: string[] };
    buf = Buffer.concat(j.audios.map((a) => Buffer.from(a, "base64")));
  } else if (p === "google-cloud") {
    const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GOOGLE_TTS_API_KEY}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: m.bcp47, name: m.cloud },
        audioConfig: { audioEncoding: "MP3", speakingRate: slow ? 0.8 : 1.0 },
      }),
    });
    if (!r.ok) throw new Error(`cloud tts ${r.status}`);
    const j = (await r.json()) as { audioContent: string };
    buf = Buffer.from(j.audioContent, "base64");
  } else {
    const parts = await getAllAudioBase64(text, { lang: m.tts!, slow, host: "https://translate.google.com", timeout: 10000 });
    buf = Buffer.concat(parts.map((x) => Buffer.from(x.base64, "base64")));
  }
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, buf);
  return buf;
}
