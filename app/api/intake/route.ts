import { NextRequest } from "next/server";
import { llmEnabled, llmIntake } from "@/lib/llm";
import { fallbackIntake } from "@/lib/fallback";
import { findRedFlags } from "@/lib/redflags";
import { FIELD_KEYS, isLang, type FieldKey, type Fields, type IntakeResult, type Lang } from "@/lib/types";
import { FOLLOWUP_ORDER } from "@/lib/i18n";
import { bad, cleanFields, limited, readJson, str } from "@/lib/api";

// Turns what the patient said into the fixed registration fields.
// Body: { transcript, lang, prior?, answerTo?, mode? }  → IntakeResult
type Body = { transcript?: unknown; lang?: unknown; prior?: unknown; answerTo?: unknown; mode?: unknown; story?: unknown };
const MODES = ["new", "answer", "fix"] as const;

export async function POST(req: NextRequest) {
  const slow = limited(req, "intake", 30);
  if (slow) return slow;
  const r = await readJson<Body>(req);
  if ("res" in r) return r.res;
  const body = r.body;
  const transcript = str(body.transcript, 4000);
  const lang: Lang = isLang(body.lang) ? body.lang : "hi";
  if (!transcript) return bad("empty");
  const prior = body.prior == null ? null : cleanFields(body.prior);
  const answerTo = (FIELD_KEYS as readonly string[]).includes(body.answerTo as string) ? (body.answerTo as FieldKey) : null;
  const mode = (MODES as readonly string[]).includes(body.mode as string) ? (body.mode as (typeof MODES)[number]) : "new";
  const story = str(body.story, 8000);

  let result: { fields: Fields; storyEn: string | null; readback: string; source: IntakeResult["source"] };
  const fb = fallbackIntake({ transcript, lang, prior, answerTo, mode });
  if (fb.source === "demo" || !llmEnabled()) {
    result = fb;
  } else {
    try {
      const out = await llmIntake({ transcript, lang, prior, answerTo, mode });
      result = { ...out, source: "llm" };
    } catch {
      result = fb; // the desk never stops because a model call failed
    }
  }

  const missing = FOLLOWUP_ORDER.filter((k) => !result.fields[k]);
  const fullText = [story, transcript].filter(Boolean).join(" ");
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
