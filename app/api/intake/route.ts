import { NextRequest } from "next/server";
import { llmEnabled, llmIntake } from "@/lib/llm";
import { fallbackIntake } from "@/lib/fallback";
import { findRedFlags } from "@/lib/redflags";
import { FIELD_KEYS, type FieldKey, type Fields, type IntakeResult, type Lang } from "@/lib/types";
import { FOLLOWUP_ORDER } from "@/lib/i18n";

// Turns what the patient said into the fixed registration fields.
// Body: { transcript, lang, prior?, answerTo?, mode? }  → IntakeResult
export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    transcript?: string; lang?: Lang; prior?: Fields | null; answerTo?: FieldKey | null; mode?: "new" | "answer" | "fix"; story?: string;
  };
  const transcript = (body.transcript ?? "").trim();
  const lang: Lang = body.lang === "hi" || body.lang === "en" ? body.lang : "ta";
  if (!transcript) return Response.json({ error: "empty" }, { status: 400 });

  let result: { fields: Fields; storyEn: string | null; readback: string; source: IntakeResult["source"] };
  const fb = fallbackIntake({ transcript, lang, prior: body.prior, answerTo: body.answerTo, mode: body.mode });
  if (fb.source === "demo" || !llmEnabled()) {
    result = fb;
  } else {
    try {
      const r = await llmIntake({ transcript, lang, prior: body.prior, answerTo: body.answerTo, mode: body.mode });
      result = { ...r, source: "llm" };
    } catch {
      result = fb; // the desk never stops because a model call failed
    }
  }

  const missing = FOLLOWUP_ORDER.filter((k) => !result.fields[k]);
  const fullText = [body.story, transcript].filter(Boolean).join(" ");
  const out: IntakeResult = {
    fields: Object.fromEntries(FIELD_KEYS.map((k) => [k, result.fields[k] ?? null])) as Fields,
    missing,
    storyEn: result.storyEn,
    readback: result.readback,
    redFlags: findRedFlags(fullText),
    source: result.source,
  };
  return Response.json(out);
}
