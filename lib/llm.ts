import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { FIELD_KEYS, type FieldKey, type Fields, type Lang, type Medicine, type Prescription } from "./types";
import { getStrings, FIELD_LABELS, langForPrompt } from "./i18n";
import { matchGeneric } from "./medicines";

// Language model layer. Small and fast model for live speech (intake, chat translation),
// the stronger model for the prescription. Every call has a keyless fallback in fallback.ts,
// so the app runs end to end with no .env at all.

export const llmEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);
const FAST = () => process.env.LLM_FAST_MODEL || "claude-haiku-5-5";
const STRONG = () => process.env.LLM_STRONG_MODEL || "claude-opus-5-5";
let _client: Anthropic | null = null;
const client = () => (_client ??= new Anthropic());

const FieldsSchema = z.object(
  Object.fromEntries(FIELD_KEYS.map((k) => [k, z.string().nullable()])) as Record<FieldKey, z.ZodNullable<z.ZodString>>
);
const IntakeSchema = z.object({ fields: FieldsSchema, storyEn: z.string(), readback: z.string() });

export async function llmIntake(input: {
  transcript: string; lang: Lang; prior?: Fields | null; answerTo?: FieldKey | null; mode?: "new" | "answer" | "fix";
}): Promise<{ fields: Fields; storyEn: string; readback: string }> {
  const L = langForPrompt(input.lang);
  const s = getStrings(input.lang);
  const system = `You fill a hospital registration form from what a patient said at the reception desk.
The patient speaks ${L}. The transcript may be in that script, in Latin letters (Hinglish, Tanglish: "mera naam Ramesh hai, teen din se bukhar"), or a mix with English medical words (sugar, BP, tablet, injection) and numbers in either language. Treat romanized text as the same language. Expect all of that; do not be confused by it.
Rules:
- Fill only what the patient actually said. Use null for anything not said. Never guess.
- Transliterate the name into Latin letters as the patient says it. Never translate a name.
- age: digits only. since: a short phrase like "3 days" or "since this morning".
- complaint: the patient's own words in plain English. No diagnosis, no medical interpretation, no suggestion of any medicine.
- conditions / medicines / allergies: plain English, keep brand or generic names as said.
- storyEn: a faithful first-person English version of everything the patient said. Keep it complete.
- readback: ONE short spoken sentence in ${L} that repeats the known name, age, complaint, since and conditions, ending with "${s.confirmQ}". Natural, as a kind receptionist would say it.
Output only the JSON object.`;

  const prior = input.prior ? `\nFields so far (keep unless corrected): ${JSON.stringify(input.prior)}` : "";
  let user: string;
  if (input.mode === "answer" && input.answerTo) {
    user = `The patient was asked "${s.questions[input.answerTo]}" (${FIELD_LABELS[input.answerTo]}) and answered: "${input.transcript}".${prior}\nMerge the answer into the fields. storyEn should include the new information.`;
  } else if (input.mode === "fix") {
    user = `The patient heard the read-back and said this correction: "${input.transcript}".${prior}\nApply the correction to the fields.`;
  } else {
    user = `The patient said: "${input.transcript}"${prior}`;
  }

  const res = await client().messages.parse({
    model: FAST(),
    max_tokens: 2048,
    output_config: { effort: "low", format: zodOutputFormat(IntakeSchema) },
    system,
    messages: [{ role: "user", content: user }],
  });
  const out = res.parsed_output;
  if (!out) throw new Error("intake parse failed");
  return out;
}

export async function llmTranslate(text: string, from: Lang, to: Lang): Promise<string> {
  const res = await client().messages.create({
    model: FAST(),
    max_tokens: 1024,
    output_config: { effort: "low" },
    system: `Translate the message from ${langForPrompt(from)} to ${langForPrompt(to)} for a doctor-patient conversation. The source may be romanized or code-mixed with English; translate the meaning. Keep medical words, medicine names and numbers exactly. Plain spoken register. Output only the translation.`,
    messages: [{ role: "user", content: text }],
  });
  const block = res.content.find((b) => b.type === "text");
  return block && block.type === "text" ? block.text.trim() : text;
}

const PrescriptionSchema = z.object({
  diagnosis: z.string(),
  medicines: z.array(
    z.object({
      name: z.string(),
      strength: z.string(),
      dose: z.string(),
      frequency: z.string(),
      timesOfDay: z.array(z.enum(["morning", "afternoon", "night"])),
      food: z.enum(["before", "after", "any"]),
      durationDays: z.number().nullable(),
    })
  ),
  advice: z.string(),
  reviewDays: z.number().nullable(),
});

export async function llmPrescription(dictation: string): Promise<Omit<Prescription, "reviewDate">> {
  const res = await client().messages.parse({
    model: STRONG(),
    max_tokens: 4096,
    output_config: { effort: "medium", format: zodOutputFormat(PrescriptionSchema) },
    system: `Turn a doctor's dictated consultation outcome into a prescription form.
Copy exactly what the doctor said. Do not add, change, complete or suggest any diagnosis, medicine, strength or duration. If something was not said, leave it empty, null or an empty list.
- name: generic name as dictated, lowercase. strength: like "40 mg". dose: like "1 tablet" (empty if not said). frequency: like "once a day".
- timesOfDay: from the dictation. "before breakfast" or "in the morning" → ["morning"]; "at night" → ["night"]; "twice a day" → ["morning","night"]; "three times a day" → ["morning","afternoon","night"]; once a day with no time → ["morning"].
- food: before / after / any (any when not said).
- durationDays: number of days, "a week" is 7. reviewDays: days until review, "a week" is 7.
- advice: the non-medicine instructions as said (diet, rest, warning signs).
Output only the JSON object.`,
    messages: [{ role: "user", content: dictation }],
  });
  const out = res.parsed_output;
  if (!out) throw new Error("prescription parse failed");
  const medicines: Medicine[] = out.medicines.map((m) => ({ ...m, inCommonList: matchGeneric(m.name).inList }));
  return { diagnosis: out.diagnosis, medicines, advice: out.advice, reviewDays: out.reviewDays };
}

const LocalSchema = z.object({ medicineNames: z.array(z.string()), advice: z.string() });

/** Transliterated medicine names and translated advice for the spoken summary. */
export async function llmLocalize(p: Prescription, lang: Lang): Promise<{ medicineNames: string[]; advice: string }> {
  if (lang === "en") return { medicineNames: p.medicines.map((m) => m.name), advice: p.advice };
  const L = langForPrompt(lang);
  const res = await client().messages.parse({
    model: FAST(),
    max_tokens: 1024,
    output_config: { effort: "low", format: zodOutputFormat(LocalSchema) },
    system: `A patient who speaks ${L} will hear a prescription summary read aloud. Transliterate each medicine name into that script so it sounds like the English name (do not translate it), in the same order. Translate the doctor's advice into simple spoken ${L}, keeping the meaning exact. Output only JSON.`,
    messages: [{ role: "user", content: JSON.stringify({ medicineNames: p.medicines.map((m) => m.name), advice: p.advice }) }],
  });
  return res.parsed_output ?? { medicineNames: p.medicines.map((m) => m.name), advice: p.advice };
}
