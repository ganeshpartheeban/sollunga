import { NextRequest } from "next/server";
import { synthesize } from "@/lib/tts";

export async function GET(req: NextRequest) {
  const text = (req.nextUrl.searchParams.get("text") ?? "").slice(0, 1200);
  const lang = req.nextUrl.searchParams.get("lang") ?? "ta";
  const slow = req.nextUrl.searchParams.get("slow") === "1";
  if (!text.trim()) return new Response("empty", { status: 400 });
  try {
    const buf = await synthesize(text, ["ta", "hi", "en"].includes(lang) ? lang : "ta", slow);
    return new Response(new Uint8Array(buf), { headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=3600" } });
  } catch {
    return new Response("tts unavailable", { status: 503 });
  }
}
