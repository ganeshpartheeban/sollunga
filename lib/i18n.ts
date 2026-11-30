import type { FieldKey, Lang } from "./types";
import { TABLES, type StringTable } from "./strings";

export { LANGS, langMeta, langForPrompt, topLangs, type LangInfo } from "./langs";

// Patient-facing strings with the placeholders turned into functions.
export type Strings = Omit<StringTable, "tokenIs" | "goToRoom" | "days" | "returnOn" | "moreTime" | "noted"> & {
  moreTime: string;
  noted: string;
  tokenIs: (n: number) => string;
  goToRoom: (t: number, r: number) => string;
  days: (n: number) => string;
  returnOn: (d: string) => string;
  anyFood: string;
};

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export function toStrings(t: StringTable): Strings {
  return {
    ...t,
    moreTime: t.moreTime ?? TABLES.en.moreTime ?? "More time",
    noted: t.noted ?? TABLES.en.noted ?? "I have my token",
    anyFood: "",
    tokenIs: (n) => fill(t.tokenIs, { n }),
    goToRoom: (tok, r) => fill(t.goToRoom, { t: tok, r }),
    days: (n) => fill(t.days, { n }),
    returnOn: (d) => fill(t.returnOn, { d }),
  };
}

const cache = new Map<Lang, Strings>();
export function getStrings(lang: Lang): Strings {
  let s = cache.get(lang);
  if (!s) { s = toStrings(TABLES[lang] ?? TABLES.en); cache.set(lang, s); }
  return s;
}

export const FIELD_LABELS: Record<FieldKey, string> = {
  name: "Name", age: "Age", sex: "Sex", phone: "Phone", area: "Area",
  complaint: "Main complaint", since: "Since", conditions: "Existing conditions",
  medicines: "Current medicines", allergies: "Allergies",
};

// Fields worth one short follow-up question, in priority order (at most three are asked).
export const FOLLOWUP_ORDER: FieldKey[] = ["name", "age", "complaint", "since", "phone", "conditions"];
