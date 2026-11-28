import { NextRequest } from "next/server";
import { canSpeak, synthesize } from "@/lib/tts";
import { isLang } from "@/lib/types";

export async function GET(req: NextRequest) {
  const text = (req.nextUrl.searchParams.get("text") ?? "").slice(0, 1200);
  const lang = req.nextUrl.searchParams.get("lang") ?? "hi";
  const slow = req.nextUrl.searchParams.get("slow") === "1";
  if (!text.trim()) return new Response("empty", { status: 400 });
  if (!isLang(lang)) return new Response("unknown language", { status: 400 });
  // No server voice for this language: the client falls back to the browser's own voice.
  if (!canSpeak(lang)) return new Response("no voice for this language", { status: 404 });
  try {
    const buf = await synthesize(text, lang, slow);
    return new Response(new Uint8Array(buf), { headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=3600" } });
  } catch {
    return new Response("tts unavailable", { status: 503 });
  }
}
