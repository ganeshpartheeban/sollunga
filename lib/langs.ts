import { LANG_CODES, type Lang } from "./types";

// One row per language. Everything language-specific in the app hangs off this table:
// the picker, speech recognition locale, spoken output, date formatting, prompts.
//
// voiceIn: the browser's own recognition (Chrome / Android) is known to take this locale.
// tts:     code for the keyless Google Translate voice (null = no keyless voice; the
//          browser's own voice is tried, then the text is shown and staff can read it).
// cloud:   Google Cloud Text-to-Speech voice, used when GOOGLE_TTS_API_KEY is set.
// speakers: first-language speakers in India, millions, Census 2011 (ordering only).
export type LangInfo = {
  code: Lang;
  label: string;
  english: string;
  script: string;
  bcp47: string;
  voiceIn: boolean;
  tts: string | null;
  cloud: string | null;
  rtl: boolean;
  speakers: number;
  /** Sarvam speech-to-text code (Saaras v4 covers all 23). */
  sarvam: string;
  /** Sarvam Bulbul has a voice for this language. */
  sarvamTts: boolean;
};

const ROWS: Record<Lang, Omit<LangInfo, "code" | "sarvam" | "sarvamTts">> = {
  hi:  { label: "हिन्दी",     english: "Hindi",     script: "Devanagari",   bcp47: "hi-IN",  voiceIn: true,  tts: "hi", cloud: "hi-IN-Standard-A", rtl: false, speakers: 528 },
  bn:  { label: "বাংলা",      english: "Bengali",   script: "Bengali",      bcp47: "bn-IN",  voiceIn: true,  tts: "bn", cloud: "bn-IN-Standard-A", rtl: false, speakers: 97 },
  mr:  { label: "मराठी",      english: "Marathi",   script: "Devanagari",   bcp47: "mr-IN",  voiceIn: true,  tts: "mr", cloud: "mr-IN-Standard-A", rtl: false, speakers: 83 },
  te:  { label: "తెలుగు",     english: "Telugu",    script: "Telugu",       bcp47: "te-IN",  voiceIn: true,  tts: "te", cloud: "te-IN-Standard-A", rtl: false, speakers: 81 },
  ta:  { label: "தமிழ்",      english: "Tamil",     script: "Tamil",        bcp47: "ta-IN",  voiceIn: true,  tts: "ta", cloud: "ta-IN-Standard-A", rtl: false, speakers: 69 },
  gu:  { label: "ગુજરાતી",    english: "Gujarati",  script: "Gujarati",     bcp47: "gu-IN",  voiceIn: true,  tts: "gu", cloud: "gu-IN-Standard-A", rtl: false, speakers: 55 },
  ur:  { label: "اردو",       english: "Urdu",      script: "Perso-Arabic", bcp47: "ur-IN",  voiceIn: true,  tts: "ur", cloud: "ur-IN-Standard-A", rtl: true,  speakers: 51 },
  kn:  { label: "ಕನ್ನಡ",      english: "Kannada",   script: "Kannada",      bcp47: "kn-IN",  voiceIn: true,  tts: "kn", cloud: "kn-IN-Standard-A", rtl: false, speakers: 44 },
  or:  { label: "ଓଡ଼ିଆ",      english: "Odia",      script: "Odia",         bcp47: "or-IN",  voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 38 },
  ml:  { label: "മലയാളം",     english: "Malayalam", script: "Malayalam",    bcp47: "ml-IN",  voiceIn: true,  tts: "ml", cloud: "ml-IN-Standard-A", rtl: false, speakers: 35 },
  pa:  { label: "ਪੰਜਾਬੀ",     english: "Punjabi",   script: "Gurmukhi",     bcp47: "pa-IN",  voiceIn: true,  tts: "pa", cloud: "pa-IN-Standard-A", rtl: false, speakers: 33 },
  as:  { label: "অসমীয়া",    english: "Assamese",  script: "Assamese",     bcp47: "as-IN",  voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 15 },
  mai: { label: "मैथिली",     english: "Maithili",  script: "Devanagari",   bcp47: "mai-IN", voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 14 },
  sat: { label: "ᱥᱟᱱᱛᱟᱲᱤ",    english: "Santali",   script: "Ol Chiki",     bcp47: "sat-IN", voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 7 },
  ks:  { label: "کٲشُر",      english: "Kashmiri",  script: "Perso-Arabic", bcp47: "ks-IN",  voiceIn: false, tts: null, cloud: null,               rtl: true,  speakers: 7 },
  ne:  { label: "नेपाली",     english: "Nepali",    script: "Devanagari",   bcp47: "ne-IN",  voiceIn: true,  tts: "ne", cloud: null,               rtl: false, speakers: 3 },
  sd:  { label: "سنڌي",       english: "Sindhi",    script: "Perso-Arabic", bcp47: "sd-Arab-IN",  voiceIn: false, tts: null, cloud: null,               rtl: true,  speakers: 3 },
  doi: { label: "डोगरी",      english: "Dogri",     script: "Devanagari",   bcp47: "doi-IN", voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 3 },
  kok: { label: "कोंकणी",     english: "Konkani",   script: "Devanagari",   bcp47: "kok-IN", voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 2 },
  mni: { label: "ꯃꯤꯇꯩꯂꯣꯟ",    english: "Manipuri",  script: "Meitei Mayek", bcp47: "mni-IN", voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 2 },
  brx: { label: "बड़ो",       english: "Bodo",      script: "Devanagari",   bcp47: "brx-IN", voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 1 },
  sa:  { label: "संस्कृतम्",   english: "Sanskrit",  script: "Devanagari",   bcp47: "sa-IN",  voiceIn: false, tts: null, cloud: null,               rtl: false, speakers: 0 },
  en:  { label: "English",    english: "English",   script: "Latin",        bcp47: "en-IN",  voiceIn: true,  tts: "en", cloud: "en-IN-Standard-A", rtl: false, speakers: 0 },
};

const SARVAM_TTS = new Set<Lang>(["hi", "en", "bn", "gu", "kn", "mr", "pa", "ta", "te", "ml", "or"]);
const sarvamCode = (l: Lang) => (l === "or" ? "od-IN" : `${l}-IN`);
const info = (code: Lang): LangInfo => ({ code, ...ROWS[code], sarvam: sarvamCode(code), sarvamTts: SARVAM_TTS.has(code) });

export const LANGS: LangInfo[] = LANG_CODES.map(info);
export const langMeta = (l: Lang): LangInfo => info(l);

/** Hospital-local order from SOLLUNGA_LANGS ("kn,ta,hi,en"); unknown codes are ignored. */
export function topLangs(env: string | undefined): Lang[] {
  if (!env) return [];
  const seen = new Set<Lang>();
  for (const raw of env.split(",")) {
    const c = raw.trim().toLowerCase();
    if ((LANG_CODES as readonly string[]).includes(c)) seen.add(c as Lang);
  }
  return [...seen];
}

/** Language name with script, for prompts: "Manipuri (Meitei Mayek script)". */
export const langForPrompt = (l: Lang) => (l === "en" ? "English" : `${ROWS[l].english} (${ROWS[l].script} script)`);
