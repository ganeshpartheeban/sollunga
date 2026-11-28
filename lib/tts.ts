import { getAllAudioBase64 } from "google-tts-api";
import { langMeta } from "./langs";
import type { Lang } from "./types";

// Spoken output for the patient. Keyless default: the public Google Translate voice through
// google-tts-api (fine for a prototype, not guaranteed to stay up). With GOOGLE_TTS_API_KEY
// set, Google Cloud Text-to-Speech is used where it has a voice. Languages with no server
// voice fall back to the browser's own voice, then to the text on screen (staff can read it).

const cache = new Map<string, Buffer>();
const MAX_CACHE = 200;

export function ttsProvider(): "google-cloud" | "google-free" {
  return process.env.GOOGLE_TTS_API_KEY ? "google-cloud" : "google-free";
}

/** Whether the server can produce audio for this language in the current configuration. */
export function canSpeak(lang: Lang): boolean {
  const m = langMeta(lang);
  return Boolean(m.tts || (process.env.GOOGLE_TTS_API_KEY && m.cloud));
}

export async function synthesize(text: string, lang: Lang, slow = false): Promise<Buffer> {
  const m = langMeta(lang);
  const key = `${lang}|${slow ? 1 : 0}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;

  let buf: Buffer;
  if (process.env.GOOGLE_TTS_API_KEY && m.cloud) {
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
  } else if (m.tts) {
    const parts = await getAllAudioBase64(text, { lang: m.tts, slow, host: "https://translate.google.com", timeout: 10000 });
    buf = Buffer.concat(parts.map((p) => Buffer.from(p.base64, "base64")));
  } else {
    throw new Error(`no voice for ${lang}`);
  }
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, buf);
  return buf;
}
