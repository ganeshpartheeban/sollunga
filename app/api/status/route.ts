import { connection } from "next/server";
import { llmEnabled } from "@/lib/llm";
import { ttsProvider } from "@/lib/tts";

export async function GET() {
  await connection();
  return Response.json({
    llm: llmEnabled() ? "ready" : "key not set",
    llmFast: process.env.LLM_FAST_MODEL || "claude-haiku-5-5",
    llmStrong: process.env.LLM_STRONG_MODEL || "claude-opus-5-5",
    tts: ttsProvider(),
    mode: llmEnabled() ? "full" : "keyless",
  });
}
