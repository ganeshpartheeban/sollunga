// Fifty common generics an OPD prescribes. A dictated medicine that is not close to one
// of these is flagged on the doctor's form so a misheard name never reaches the pharmacy.
export const COMMON_GENERICS = [
  "paracetamol", "ibuprofen", "diclofenac", "aceclofenac", "naproxen", "aspirin", "tramadol",
  "amoxicillin", "amoxicillin clavulanate", "azithromycin", "ciprofloxacin", "levofloxacin",
  "doxycycline", "cefixime", "cefuroxime", "metronidazole", "ofloxacin", "cotrimoxazole",
  "pantoprazole", "omeprazole", "rabeprazole", "ranitidine", "domperidone", "ondansetron",
  "metoclopramide", "loperamide", "ors",
  "cetirizine", "levocetirizine", "chlorpheniramine", "montelukast", "salbutamol", "budesonide",
  "metformin", "glimepiride", "gliclazide", "insulin",
  "amlodipine", "telmisartan", "losartan", "atenolol", "metoprolol", "enalapril", "hydrochlorothiazide",
  "atorvastatin", "rosuvastatin",
  "prednisolone", "dexamethasone", "hydrocortisone",
  "iron folic acid", "folic acid", "vitamin d", "calcium", "vitamin b complex",
  "albendazole", "chloroquine", "artemether", "fluconazole", "clotrimazole", "acyclovir",
];

function lev(a: string, b: string) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

export function matchGeneric(name: string): { match: string | null; inList: boolean } {
  const q = name.toLowerCase().replace(/[^a-z ]/g, "").trim();
  if (!q) return { match: null, inList: false };
  let best: string | null = null, bestD = 99;
  for (const g of COMMON_GENERICS) {
    const d = lev(q, g);
    if (d < bestD) { bestD = d; best = g; }
    if (g.startsWith(q) && q.length >= 4 && bestD > 1) { bestD = 1; best = g; }
  }
  const tol = q.length <= 6 ? 1 : 2;
  return bestD <= tol ? { match: best, inList: true } : { match: null, inList: false };
}

/** Finds generic names mentioned anywhere in free text (used by the keyless parser). */
export function findGenerics(text: string): string[] {
  const t = text.toLowerCase();
  const found: string[] = [];
  for (const g of COMMON_GENERICS) if (t.includes(g)) found.push(g);
  // also catch near-misses word by word
  for (const w of t.split(/[^a-z]+/)) {
    if (w.length < 5) continue;
    const { match } = matchGeneric(w);
    if (match && !found.includes(match)) found.push(match);
  }
  return found;
}
