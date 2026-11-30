import { NextRequest } from "next/server";
import { llmEnabled, llmPrescription } from "@/lib/llm";
import { fallbackPrescription } from "@/lib/fallback";
import { bad, limited, readJson, str } from "@/lib/api";

// Doctor's dictation → draft prescription form. Nothing is stored until the doctor confirms.
export async function POST(req: NextRequest) {
  const slow = limited(req, "prescription", 30);
  if (slow) return slow;
  const r = await readJson<{ dictation?: unknown }>(req);
  if ("res" in r) return r.res;
  const text = str(r.body.dictation, 4000);
  if (!text) return bad("empty");
  if (llmEnabled()) {
    try {
      return Response.json({ ...(await llmPrescription(text)), source: "llm" });
    } catch { /* fall through */ }
  }
  return Response.json({ ...fallbackPrescription(text), source: "fallback" });
}
