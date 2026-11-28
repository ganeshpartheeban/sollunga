import { emptyFields, type FieldKey, type Fields, type Lang, type Medicine, type Prescription } from "./types";
import { getStrings } from "./i18n";
import { findGenerics } from "./medicines";
import { firstNumber, wordsToDigits } from "./numbers";
import { findDemo } from "./demo";

// Keyless mode. Everything here is deterministic and runs with no .env: the sample stories
// come back fully filled, free speech is kept whole as the complaint and the follow-up
// questions fill the rest, and the dictated prescription is parsed with rules.

// "age" / "years" in the languages the browser can listen in.
const AGE_WORDS = /year|age|umar|umr|saal|vayasu|vayadu|vayas|varsha|boyos|boyosh|வயசு|வயது|उम्र|साल|वय|वर्ष|उमेर|వయసు|ఏళ్ళు|సంవత్సర|ವಯಸ್ಸು|ವರ್ಷ|വയസ്സ്|വയസ്|ઉંમર|વર્ષ|বয়স|বছর|ਉਮਰ|ਸਾਲ|عمر|سال|ବୟସ|ବର୍ଷ/i;

export function fallbackIntake(input: {
  transcript: string; lang: Lang; prior?: Fields | null; answerTo?: FieldKey | null; mode?: "new" | "answer" | "fix";
}): { fields: Fields; storyEn: string | null; readback: string; source: "fallback" | "demo" } {
  if (!input.mode || input.mode === "new") {
    const demo = findDemo(input.transcript);
    if (demo) return { fields: { ...demo.fields }, storyEn: demo.storyEn, readback: demo.readback, source: "demo" };
    const fields = emptyFields();
    fields.complaint = input.transcript.trim();
    const n = firstNumber(input.transcript);
    if (n && n > 0 && n < 110 && AGE_WORDS.test(input.transcript)) fields.age = String(n);
    return { fields, storyEn: input.lang === "en" ? input.transcript : null, readback: readbackFrom(fields, input.lang), source: "fallback" };
  }
  const fields: Fields = { ...(input.prior ?? emptyFields()) };
  if (input.mode === "answer" && input.answerTo) {
    let v = input.transcript.trim();
    if (input.answerTo === "age") { const n = firstNumber(v); if (n) v = String(n); }
    if (input.answerTo === "phone") v = wordsToDigits(v).replace(/[^\d]/g, "").replace(/(\d{5})(\d{5})/, "$1 $2") || v;
    if (input.answerTo === "since") { const n = firstNumber(v); if (n) v = `${n} days`; }
    fields[input.answerTo] = v;
  } else if (input.mode === "fix") {
    // Without a model we cannot place a free-form correction; keep it visible for the doctor.
    fields.complaint = [fields.complaint, `(correction: ${input.transcript.trim()})`].filter(Boolean).join(" ");
  }
  const storyEn = input.lang === "en" ? [input.prior?.complaint, input.transcript].filter(Boolean).join(". ") : null;
  return { fields, storyEn, readback: readbackFrom(fields, input.lang), source: "fallback" };
}

function readbackFrom(f: Fields, lang: Lang): string {
  const s = getStrings(lang);
  const parts = [f.name, f.age, f.complaint, f.since, f.conditions].filter(Boolean);
  return parts.join(", ") + ". " + s.confirmQ;
}

export function fallbackPrescription(dictation: string): Omit<Prescription, "reviewDate"> {
  const t = wordsToDigits(dictation).replace(/\s+/g, " ").trim();
  const low = t.toLowerCase();

  const diagMatch = low.match(/diagnosis\s*(?:is|:)?\s*([^.,;]+)/);
  const diagnosis = diagMatch ? cap(diagMatch[1].trim()) : "";

  // Split into clauses; a clause with a strength or a known generic is a medicine.
  const clauses = t.split(/[.;,]|\band\b/).map((c) => c.trim()).filter(Boolean);
  const medicines: Medicine[] = [];
  let advice: string[] = [];
  let reviewDays: number | null = null;

  for (const c of clauses) {
    const lc = c.toLowerCase();
    if (/^diagnosis/.test(lc)) continue;
    const rv = lc.match(/review\s*(?:in|after)?\s*(\d+)\s*(day|days|week|weeks)?/);
    if (rv) { reviewDays = parseInt(rv[1], 10) * (/week/.test(rv[2] ?? "") ? 7 : 1); continue; }
    const generics = findGenerics(lc);
    const strength = lc.match(/(\d+(?:\.\d+)?)\s*(mg|milligram(?:s)?|ml|millilit(?:re|er)s?|mcg|microgram(?:s)?|g|gram(?:s)?|iu)\b/);
    if (generics.length || strength) {
      const name = generics[0] ?? (lc.match(/([a-z]{4,})\s+\d+\s*(?:mg|ml|mcg|g)/)?.[1] ?? "");
      const freqM = lc.match(/(once|twice|thrice|three times|two times|four times|\d+\s*times)\s*(?:a|per|in a)?\s*day|(?:every|each)\s*(morning|night|evening)|(?:at|in the)\s*(night|morning|evening|afternoon)/);
      const times: Medicine["timesOfDay"] = [];
      if (/morning|breakfast/.test(lc)) times.push("morning");
      if (/afternoon|lunch/.test(lc)) times.push("afternoon");
      if (/night|evening|dinner|bed/.test(lc)) times.push("night");
      if (!times.length) {
        if (/twice|two times/.test(lc)) times.push("morning", "night");
        else if (/thrice|three times/.test(lc)) times.push("morning", "afternoon", "night");
        else times.push("morning");
      }
      const food: Medicine["food"] = /before\s*(food|meals?|breakfast|lunch|dinner|eating)/.test(lc) ? "before" : /after\s*(food|meals?|breakfast|lunch|dinner|eating)/.test(lc) ? "after" : "any";
      const dur = lc.match(/for\s*(\d+)\s*(day|days|week|weeks)/) ?? lc.match(/(\d+)\s*(days)/);
      const doseM = lc.match(/(\d+|half|one|two)\s*(tablet|tablets|tab|capsule|capsules|spoon|spoons|ml|drops?)/);
      medicines.push({
        name,
        strength: strength ? `${strength[1]} ${unit(strength[2])}` : "",
        dose: doseM ? `${doseM[1]} ${doseM[2]}` : "",
        frequency: freqM ? freqM[0].trim() : times.length === 1 ? "once a day" : `${times.length} times a day`,
        timesOfDay: times,
        food,
        durationDays: dur ? parseInt(dur[1], 10) * (/week/.test(dur[2]) ? 7 : 1) : null,
        inCommonList: generics.length > 0,
      });
    } else if (/^(avoid|drink|take|rest|eat|do not|don'?t|no |use|apply|come|keep|stop|reduce|plenty|warm|cold)/.test(lc) || lc.split(" ").length >= 3) {
      advice.push(cap(c));
    }
  }
  advice = advice.filter((a) => !/^diagnosis/i.test(a));
  return { diagnosis, medicines, advice: advice.join(". "), reviewDays };
}

const unit = (u: string) => (/^milligram/.test(u) ? "mg" : /^millilit/.test(u) ? "ml" : /^microgram/.test(u) ? "mcg" : /^gram/.test(u) ? "g" : u);
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
