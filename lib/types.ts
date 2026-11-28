// The 22 scheduled languages of India plus English, ordered by first-language speakers.
export const LANG_CODES = [
  "hi", "bn", "mr", "te", "ta", "gu", "ur", "kn", "or", "ml", "pa", "as",
  "mai", "sat", "ks", "ne", "sd", "doi", "kok", "mni", "brx", "sa", "en",
] as const;
export type Lang = (typeof LANG_CODES)[number];
export const isLang = (x: unknown): x is Lang => typeof x === "string" && (LANG_CODES as readonly string[]).includes(x);

export const FIELD_KEYS = [
  "name", "age", "sex", "phone", "area",
  "complaint", "since", "conditions", "medicines", "allergies",
] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];
export type Fields = Record<FieldKey, string | null>;

export const emptyFields = (): Fields =>
  Object.fromEntries(FIELD_KEYS.map((k) => [k, null])) as Fields;

export type TimeOfDay = "morning" | "afternoon" | "night";

export type Medicine = {
  name: string;
  nameLocal?: string | null;
  strength: string;
  dose: string;
  frequency: string;
  timesOfDay: TimeOfDay[];
  food: "before" | "after" | "any";
  durationDays: number | null;
  inCommonList: boolean;
};

export type Prescription = {
  diagnosis: string;
  medicines: Medicine[];
  advice: string;
  adviceLocal?: string | null;
  reviewDays: number | null;
  reviewDate: string | null;
  confirmedAt?: string;
  summaryLocal?: string | null;
};

export type ChatMessage = {
  id: string;
  from: "doctor" | "patient";
  text: string;
  translated: string | null;
  audio?: string | null;
  at: string;
};

export type RedFlag = { label: string; quote: string };

export type VisitStatus = "waiting" | "called" | "in_room" | "prescribed" | "dispensed";

export type Visit = {
  id: string;
  token: number;
  lang: Lang;
  fields: Fields;
  story: string;
  storyEn: string | null;
  redFlags: RedFlag[];
  redFlagAck: boolean;
  status: VisitStatus;
  room: number | null;
  messages: ChatMessage[];
  prescription: Prescription | null;
  createdAt: string;
  updatedAt: string;
};

export type IntakeResult = {
  fields: Fields;
  missing: FieldKey[];
  storyEn: string | null;
  readback: string;
  redFlags: RedFlag[];
  source: "llm" | "fallback" | "demo";
};
