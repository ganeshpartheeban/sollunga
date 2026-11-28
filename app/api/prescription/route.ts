import { NextRequest } from "next/server";
import { llmEnabled, llmPrescription } from "@/lib/llm";
import { fallbackPrescription } from "@/lib/fallback";

// Doctor's dictation → draft prescription form. Nothing is stored until the doctor confirms.
export async function POST(req: NextRequest) {
  const { dictation } = (await req.json()) as { dictation?: string };
  const text = (dictation ?? "").trim();
  if (!text) return Response.json({ error: "empty" }, { status: 400 });
  if (llmEnabled()) {
    try {
      return Response.json({ ...(await llmPrescription(text)), source: "llm" });
    } catch { /* fall through */ }
  }
  return Response.json({ ...fallbackPrescription(text), source: "fallback" });
}
