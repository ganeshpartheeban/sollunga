import { NextRequest } from "next/server";
import { canSpeak, synthesize } from "@/lib/tts";
import { isLang } from "@/lib/types";
import { limited, readJson, str } from "@/lib/api";

// Text → spoken audio. The app POSTs (so what the patient said never sits in a URL, a proxy
// log or the browser history); GET stays for quick checks with curl.
const MAX_TEXT = 1200;

async function speak(req: NextRequest, text: string, lang: string, slow: boolean) {
  const busy = limited(req, "tts", 120);
  if (busy) return busy;
  if (!text.trim()) return new Response("empty", { status: 400 });
  if (!isLang(lang)) return new Response("unknown language", { status: 400 });
  // No server voice for this language: the client falls back to the browser's own voice.
  if (!canSpeak(lang)) return new Response("no voice for this language", { status: 404 });
  try {
    const buf = await synthesize(text, lang, slow);
    return new Response(new Uint8Array(buf), { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
  } catch {
    return new Response("tts unavailable", { status: 503 });
  }
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  return speak(req, (q.get("text") ?? "").slice(0, MAX_TEXT), q.get("lang") ?? "hi", q.get("slow") === "1");
}

export async function POST(req: NextRequest) {
  const r = await readJson<{ text?: unknown; lang?: unknown; slow?: unknown }>(req, 20_000);
  if ("res" in r) return r.res;
  return speak(req, str(r.body.text, MAX_TEXT), typeof r.body.lang === "string" ? r.body.lang : "hi", r.body.slow === true || r.body.slow === 1);
}
