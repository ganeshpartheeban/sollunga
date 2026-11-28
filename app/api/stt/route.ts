import { NextRequest } from "next/server";
import { sttProvider, transcribe } from "@/lib/stt";
import { isLang } from "@/lib/types";
import { LANG_CODES } from "@/lib/types";

// Browser recording in → transcript out. multipart: file (webm/opus, mp4, wav…), lang (code or "unknown").
export async function POST(req: NextRequest) {
  if (sttProvider() !== "sarvam") return Response.json({ error: "no server speech recognition (SARVAM_API_KEY not set)" }, { status: 503 });
  const fd = await req.formData();
  const file = fd.get("file");
  const lang = String(fd.get("lang") ?? "unknown");
  if (!(file instanceof Blob) || file.size === 0) return Response.json({ error: "no audio" }, { status: 400 });
  if (file.size > 6_000_000) return Response.json({ error: "audio too long" }, { status: 413 });
  try {
    const t = await transcribe(file, isLang(lang) ? lang : "unknown", (file as File).name || "speech.webm");
    // Map Sarvam's "od-IN" style code back to ours so the picker can use a detected language.
    const detected = t.language ? LANG_CODES.find((c) => (c === "or" ? "od-IN" : `${c}-IN`) === t.language) ?? null : null;
    return Response.json({ text: t.text, language: detected, confidence: t.confidence });
  } catch {
    return Response.json({ error: "speech recognition failed" }, { status: 502 });
  }
}
