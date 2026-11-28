import { connection } from "next/server";
import { llmEnabled } from "@/lib/llm";
import { canSpeak, ttsProvider } from "@/lib/tts";
import { sttProvider } from "@/lib/stt";
import { LANGS, topLangs } from "@/lib/langs";

export async function GET() {
  await connection();
  const stt = sttProvider();
  return Response.json({
    llm: llmEnabled() ? "ready" : "key not set",
    llmFast: process.env.LLM_FAST_MODEL || "claude-haiku-5-5",
    llmStrong: process.env.LLM_STRONG_MODEL || "claude-opus-5-5",
    tts: ttsProvider(),
    stt,
    mode: llmEnabled() ? "full" : "keyless",
    languages: LANGS.length,
    voiceIn: LANGS.filter((l) => stt === "sarvam" || l.voiceIn).map((l) => l.code),
    voiceOut: LANGS.filter((l) => canSpeak(l.code)).map((l) => l.code),
    topLangs: topLangs(process.env.SOLLUNGA_LANGS),
  });
}
