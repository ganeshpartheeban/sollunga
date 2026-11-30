import type { FieldKey, TimeOfDay } from "../types";

// Every patient-facing string, as plain data so a table is one file per language.
// Placeholders: {n} number, {t} token, {r} room, {d} date.
export type StringTable = {
  touchLanguage: string;
  intro: string;
  hold: string;
  listening: string;
  processing: string;
  didntCatch: string;
  callStaff: string;
  staffComing: string;
  typeHint: string;
  send: string;
  noSpeech: string;
  noVoiceIn: string;
  noVoiceOut: string;
  confirmQ: string;
  yes: string;
  fix: string;
  fixPrompt: string;
  tokenIs: string;
  pleaseSit: string;
  goToRoom: string;
  imWithDoctor: string;
  doctorAsks: string;
  answerHint: string;
  waitDoctor: string;
  summaryIntro: string;
  times: Record<TimeOfDay, string>;
  beforeFood: string;
  afterFood: string;
  days: string;
  returnOn: string;
  repeat: string;
  slower: string;
  showPharmacy: string;
  medsReady: string;
  translationMissing: string;
  questions: Record<FieldKey, string>;
  digitByDigit: string;
  startOver: string;
  /** Month names when the runtime's locale data is in the wrong script (Manipuri). */
  months?: string[];
  /** The app name in this language ("Sollunga" is Tamil for "please tell me") and its Latin spelling. */
  appName: string;
  appNameLatin: string;
  /** Hands-free prompts. */
  sayLanguage: string;
  sayYesOrNo: string;
  sayRepeatOrSlower: string;
  tapToStart: string;
  // Kiosk only, optional: tables without them fall back to English (icons carry the meaning).
  moreTime?: string;
  noted?: string;
};
