import { getStrings, langMeta } from "./i18n";
import { TABLES } from "./strings";
import type { Lang, Medicine, Prescription } from "./types";

export function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "5 டிசம்பர்" – month name from the runtime's locale data (Node ships full ICU), Latin digits. */
export function formatDateLocal(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = TABLES[lang]?.months;
  if (months) return `${d} ${months[m - 1]}`;
  try {
    return new Intl.DateTimeFormat(`${langMeta(lang).bcp47}-u-nu-latn`, { day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
  } catch {
    return `${d}/${m}/${y}`;
  }
}

export function foodWord(food: Medicine["food"], lang: Lang) {
  const s = getStrings(lang);
  return food === "before" ? s.beforeFood : food === "after" ? s.afterFood : s.anyFood;
}

export function timesWords(times: Medicine["timesOfDay"], lang: Lang) {
  const s = getStrings(lang);
  return times.map((t) => s.times[t]).join(", ");
}

/** One spoken sentence per medicine, in the patient's language, from the confirmed form. */
export function medicineSentence(m: Medicine, lang: Lang): string {
  const s = getStrings(lang);
  const parts = [m.nameLocal || m.name, m.strength, m.dose, timesWords(m.timesOfDay, lang), foodWord(m.food, lang)];
  if (m.durationDays) parts.push(s.days(m.durationDays));
  return parts.filter(Boolean).join(", ") + ".";
}

export function buildSummary(p: Prescription, lang: Lang): string {
  const s = getStrings(lang);
  const lines = [s.summaryIntro + ":", ...p.medicines.map((m) => medicineSentence(m, lang))];
  const advice = p.adviceLocal || p.advice;
  if (advice) lines.push(advice.endsWith(".") ? advice : advice + ".");
  if (p.reviewDate) lines.push(s.returnOn(formatDateLocal(p.reviewDate, lang)));
  return lines.join(" ");
}
