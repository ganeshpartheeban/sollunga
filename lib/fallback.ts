import { emptyFields, type FieldKey, type Fields, type Lang, type Medicine, type Prescription } from "./types";
import { getStrings } from "./i18n";
import { findGenerics } from "./medicines";
import { wordsToDigits } from "./numbers";
import { findDemo } from "./demo";

// Keyless mode. Everything here is deterministic and runs with no .env: the sample stories
// come back fully filled, free speech is kept whole as the complaint and the follow-up
// questions fill the rest, and the dictated prescription is parsed with rules.

// "age" in the languages the browser can listen in. The number must sit next to a word that
// means age, or follow "I am" / "years old": "village", "3 days" and "two years of knee pain"
// must never become an age. A bare "years" is a duration until a person says otherwise.
const AGE_WORD = "age|aged|umar|umr|vayasu|vayadu|vayas|boyos|boyosh|வயசு|வயது|उम्र|उमेर|वय|వయసు|ವಯಸ್ಸು|വയസ്സ്|വയസ്|ઉંમર|বয়স|ਉਮਰ|عمر|ବୟସ";
const AGE_AFTER = new RegExp(`(?<![a-z])(?:${AGE_WORD})\\W{0,8}?(\\d{1,3})(?!\\d)`, "i");
const AGE_BEFORE = new RegExp(`(?<!\\d)(\\d{1,3})\\s*(?:years?\\s*old|yrs?\\s*old|saal\\s*k[aei]|साल\\s*क[ाीे]|${AGE_WORD})`, "i");
const AGE_I_AM = /(?:\bi\s*am|\bi'm|\bage\s*is|मेरी\s*उम्र|என்\s*வயசு|என்\s*வயது)\s*(\d{1,3})(?!\d)/i;

/** The patient's age if a number stands next to an age word, else null. */
export function ageFrom(text: string): number | null {
  const t = wordsToDigits(text);
  const m = AGE_BEFORE.exec(t) ?? AGE_AFTER.exec(t) ?? AGE_I_AM.exec(t);
  const n = m ? parseInt(m[1], 10) : NaN;
  return n > 0 && n < 110 ? n : null;
}

// "since": keep the unit the patient said, in English, instead of calling everything days.
// (\b only knows ASCII letters, so the boundary is "not after a Latin letter".)
const UNITS: [RegExp, string][] = [
  [/(?<![a-z])(?:days?|din|dino|dinon|நாள்|நாட்கள்|நாளா|दिन|दिनों|రోజు|రోజులు|ದಿನ|ದಿನಗಳ|ദിവസ|દિવસ|দিন|ਦਿਨ|دن|ଦିନ)/i, "days"],
  [/(?<![a-z])(?:weeks?|hafta|hafte|hafton|வாரம்|வாரமா|हफ़्ता|हफ्ता|हफ्ते|हफ़्ते|सप्ताह|వారం|వారాల|ವಾರ|ആഴ്ച|અઠવાડિય|সপ্তাহ|ਹਫ਼ਤ|ہفت|ସପ୍ତାହ)/i, "weeks"],
  [/(?<![a-z])(?:months?|mahina|mahine|mahino|மாசம்|மாசமா|மாதம்|महीना|महीने|महिना|महिने|నెల|నెలల|ತಿಂಗಳ|മാസ|મહિન|মাস|ਮਹੀਨ|مہین|ମାସ)/i, "months"],
  [/(?<![a-z])(?:years?|saal|sal|varsh|வருஷம்|வருஷமா|வருடம்|साल|वर्ष|सालों|ఏళ్ళు|సంవత్సర|ವರ್ಷ|വർഷ|વર્ષ|বছর|ਸਾਲ|سال|ବର୍ଷ)/i, "years"],
];
export function sinceFrom(text: string): string {
  const t = wordsToDigits(text);
  const n = t.match(/\d+/);
  if (!n) return text.trim();
  const unit = UNITS.find(([re]) => re.test(t))?.[1];
  return unit ? `${n[0]} ${unit}` : text.trim();
}

export function fallbackIntake(input: {
  transcript: string; lang: Lang; prior?: Fields | null; answerTo?: FieldKey | null; mode?: "new" | "answer" | "fix";
}): { fields: Fields; storyEn: string | null; readback: string; source: "fallback" | "demo" } {
  if (!input.mode || input.mode === "new") {
    const demo = findDemo(input.transcript);
    if (demo) return { fields: { ...demo.fields }, storyEn: demo.storyEn, readback: demo.readback, source: "demo" };
    const fields = emptyFields();
    fields.complaint = input.transcript.trim();
    const age = ageFrom(input.transcript);
    if (age) fields.age = String(age);
    return { fields, storyEn: input.lang === "en" ? input.transcript : null, readback: readbackFrom(fields, input.lang), source: "fallback" };
  }
  const fields: Fields = { ...(input.prior ?? emptyFields()) };
  if (input.mode === "answer" && input.answerTo) {
    let v = input.transcript.trim();
    if (input.answerTo === "age") { const n = ageFrom(v) ?? firstSmallNumber(v); if (n) v = String(n); }
    if (input.answerTo === "phone") v = wordsToDigits(v).replace(/[^\d]/g, "").replace(/(\d{5})(\d{5})/, "$1 $2") || v;
    if (input.answerTo === "since") v = sinceFrom(v);
    fields[input.answerTo] = v;
  } else if (input.mode === "fix") {
    // Without a model we cannot place a free-form correction; keep it visible for the doctor.
    fields.complaint = [fields.complaint, `(correction: ${input.transcript.trim()})`].filter(Boolean).join(" ");
  }
  const storyEn = input.lang === "en" ? [input.prior?.complaint, input.transcript].filter(Boolean).join(". ") : null;
  return { fields, storyEn, readback: readbackFrom(fields, input.lang), source: "fallback" };
}

/** For a direct answer to "how old are you": the first number under 110. */
function firstSmallNumber(text: string): number | null {
  const m = wordsToDigits(text).match(/(?<!\d)(\d{1,3})(?!\d)/);
  const n = m ? parseInt(m[1], 10) : NaN;
  return n > 0 && n < 110 ? n : null;
}

function readbackFrom(f: Fields, lang: Lang): string {
  const s = getStrings(lang);
  const parts = [f.name, f.age, f.complaint, f.since, f.conditions].filter(Boolean);
  return parts.join(", ") + ". " + s.confirmQ;
}

const STRENGTH = /(\d+(?:\.\d+)?)\s*(mg|milligram(?:s)?|ml|millilit(?:re|er)s?|mcg|microgram(?:s)?|g|gram(?:s)?|iu)\b/;

export function fallbackPrescription(dictation: string): Omit<Prescription, "reviewDate"> {
  // "six fifty mg" → "650 mg"; dots inside numbers ("0.5 mg") are kept.
  const t = wordsToDigits(dictation).replace(/\b([1-9])\s+(\d{2})\s*(?=(?:mg|ml|mcg|g)\b)/gi, "$1$2 ").replace(/\s+/g, " ").trim();
  const low = t.toLowerCase();

  const diagMatch = low.match(/diagnosis\s*(?:is|:)?\s*([^.,;]+)/);
  const diagnosis = diagMatch ? cap(diagMatch[1].trim()) : "";

  // Sentences and "and" separate items. Inside a sentence, comma pieces that carry no medicine
  // of their own ("twice a day", "after food", "for 5 days") belong to the medicine before them,
  // which is how Wispr Flow punctuates dictation.
  const sentences = t.split(/(?<!\d)\.(?!\d)|;|\band\b/).map((c) => c.trim()).filter(Boolean);
  const clauses: string[] = [];
  for (const sentence of sentences) {
    const first = clauses.length; // pieces only ever join a medicine from the same sentence
    for (const piece of sentence.split(",").map((p) => p.trim()).filter(Boolean)) {
      const lp = piece.toLowerCase();
      const own = findGenerics(lp).length > 0 || STRENGTH.test(lp) || /^(diagnosis|review)/.test(lp);
      if (!own && clauses.length > first && isMedicine(clauses[clauses.length - 1])) clauses[clauses.length - 1] += ", " + piece;
      else clauses.push(piece);
    }
  }
  const medicines: Medicine[] = [];
  let advice: string[] = [];
  let reviewDays: number | null = null;

  for (const c of clauses) {
    const lc = c.toLowerCase();
    if (/^diagnosis/.test(lc)) continue;
    const rv = lc.match(/review\s*(?:in|after)?\s*(\d+)\s*(day|days|week|weeks)?/);
    if (rv) { reviewDays = parseInt(rv[1], 10) * (/week/.test(rv[2] ?? "") ? 7 : 1); continue; }
    const generics = findGenerics(lc);
    const strength = lc.match(STRENGTH);
    if (generics.length || strength) {
      const name = generics[0] ?? (lc.match(/([a-z]{4,})\s+\d+(?:\.\d+)?\s*(?:mg|ml|mcg|g)/)?.[1] ?? "");
      const freqM = lc.match(/(once|twice|thrice|three times|two times|four times|\d+\s*times)\s*(?:a|per|in a)?\s*day|(?:every|each)\s*(morning|night|evening)|(?:at|in the)\s*(night|morning|evening|afternoon)/);
      const times: Medicine["timesOfDay"] = [];
      if (/morning|breakfast/.test(lc)) times.push("morning");
      if (/afternoon|lunch/.test(lc)) times.push("afternoon");
      if (/night|evening|dinner|bed/.test(lc)) times.push("night");
      if (!times.length) {
        if (/\b(twice|2 times|two times)\b/.test(lc)) times.push("morning", "night");
        else if (/\b(thrice|3 times|three times|4 times|four times)\b/.test(lc)) times.push("morning", "afternoon", "night");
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

const isMedicine = (clause: string) => { const lc = clause.toLowerCase(); return findGenerics(lc).length > 0 || STRENGTH.test(lc); };
const unit = (u: string) => (/^milligram/.test(u) ? "mg" : /^millilit/.test(u) ? "ml" : /^microgram/.test(u) ? "mcg" : /^gram/.test(u) ? "g" : u);
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
