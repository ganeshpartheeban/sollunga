export type Lang = "ta" | "hi" | "en";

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
