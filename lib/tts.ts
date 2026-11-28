import { getAllAudioBase64 } from "google-tts-api";

// Spoken output for the patient. Keyless default: the public Google Translate voice through
// google-tts-api (fine for a prototype, not guaranteed to stay up). With GOOGLE_TTS_API_KEY
// set, Google Cloud Text-to-Speech is used instead. See the deck for the production options.

const cache = new Map<string, Buffer>();
const MAX_CACHE = 200;

export function ttsProvider(): "google-cloud" | "google-free" {
  return process.env.GOOGLE_TTS_API_KEY ? "google-cloud" : "google-free";
}

const CLOUD_VOICES: Record<string, string> = { ta: "ta-IN-Standard-A", hi: "hi-IN-Standard-A", en: "en-IN-Standard-A" };

export async function synthesize(text: string, lang: string, slow = false): Promise<Buffer> {
  const key = `${lang}|${slow ? 1 : 0}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;

  let buf: Buffer;
  if (process.env.GOOGLE_TTS_API_KEY) {
    const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GOOGLE_TTS_API_KEY}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: `${lang}-IN`, name: CLOUD_VOICES[lang] },
        audioConfig: { audioEncoding: "MP3", speakingRate: slow ? 0.8 : 1.0 },
      }),
    });
    if (!r.ok) throw new Error(`cloud tts ${r.status}`);
    const j = (await r.json()) as { audioContent: string };
    buf = Buffer.from(j.audioContent, "base64");
  } else {
    const parts = await getAllAudioBase64(text, { lang, slow, host: "https://translate.google.com", timeout: 10000 });
    buf = Buffer.concat(parts.map((p) => Buffer.from(p.base64, "base64")));
  }
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, buf);
  return buf;
}
