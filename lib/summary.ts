import { STRINGS, langMeta } from "./i18n";
import type { Lang, Medicine, Prescription } from "./types";

const MONTHS: Record<Lang, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ta: ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"],
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
};

export function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDateLocal(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split("-").map(Number);
  void y;
  return `${d} ${MONTHS[lang][m - 1]}`;
}

export function foodWord(food: Medicine["food"], lang: Lang) {
  const s = STRINGS[lang];
  return food === "before" ? s.beforeFood : food === "after" ? s.afterFood : s.anyFood;
}

export function timesWords(times: Medicine["timesOfDay"], lang: Lang) {
  const s = STRINGS[lang];
  return times.map((t) => s.times[t]).join(", ");
}

/** One spoken sentence per medicine, in the patient's language, from the confirmed form. */
export function medicineSentence(m: Medicine, lang: Lang): string {
  const s = STRINGS[lang];
  const parts = [m.nameLocal || m.name, m.strength, m.dose, timesWords(m.timesOfDay, lang), foodWord(m.food, lang)];
  if (m.durationDays) parts.push(s.days(m.durationDays));
  return parts.filter(Boolean).join(", ") + ".";
}

export function buildSummary(p: Prescription, lang: Lang): string {
  const s = STRINGS[lang];
  const lines = [s.summaryIntro + ":", ...p.medicines.map((m) => medicineSentence(m, lang))];
  const advice = p.adviceLocal || p.advice;
  if (advice) lines.push(advice.endsWith(".") ? advice : advice + ".");
  if (p.reviewDate) lines.push(s.returnOn(formatDateLocal(p.reviewDate, lang)));
  return lines.join(" ");
}

export const ttsLang = (lang: Lang) => langMeta(lang).tts;
