import { LANG_CODES, type Lang } from "./types";

// Words the hands-free loop listens for. Lists are global across languages: a Tamil speaker
// will not say the Hindi "नहीं", so cross-language false matches are not a practical problem,
// and English words ("yes", "slower") work in every language.

const LANG_NAMES: Record<Lang, string[]> = {
  hi: ["hindi", "हिंदी", "हिन्दी"],
  bn: ["bengali", "bangla", "বাংলা"],
  mr: ["marathi", "मराठी"],
  te: ["telugu", "తెలుగు"],
  ta: ["tamil", "tamizh", "thamizh", "தமிழ்"],
  gu: ["gujarati", "gujrati", "ગુજરાતી"],
  ur: ["urdu", "اردو"],
  kn: ["kannada", "canada", "ಕನ್ನಡ"],
  or: ["odia", "oriya", "odiya", "ଓଡ଼ିଆ", "ଓଡିଆ"],
  ml: ["malayalam", "മലയാളം"],
  pa: ["punjabi", "panjabi", "ਪੰਜਾਬੀ"],
  as: ["assamese", "asamiya", "axomiya", "অসমীয়া"],
  mai: ["maithili", "मैथिली"],
  sat: ["santali", "santhali", "ᱥᱟᱱᱛᱟᱲᱤ"],
  ks: ["kashmiri", "koshur", "کٲشُر", "कॉशुर"],
  ne: ["nepali", "नेपाली"],
  sd: ["sindhi", "سنڌي", "सिंधी"],
  doi: ["dogri", "डोगरी"],
  kok: ["konkani", "कोंकणी"],
  mni: ["manipuri", "meitei", "meiteilon", "ꯃꯤꯇꯩꯂꯣꯟ", "মৈতৈলোন"],
  brx: ["bodo", "boro", "बड़ो", "बर'"],
  sa: ["sanskrit", "संस्कृत"],
  en: ["english", "angrezi", "inglish"],
};

const YES = ["yes", "yeah", "yep", "correct", "right", "ok", "okay", "fine", "sure", "haan", "ha", "aama", "sari", "avunu", "houdu", "athe",
  "हाँ", "हां", "सही", "ठीक", "जी", "ஆமா", "ஆம்", "சரி", "అవును", "సరే", "కరెక్ట్", "ಹೌದು", "ಸರಿ", "അതെ", "ശരി", "हो", "होय", "बरोबर",
  "હા", "બરાબર", "સાચું", "হ্যাঁ", "হাঁ", "ঠিক", "সঠিক", "ਹਾਂ", "ਸਹੀ", "ਠੀਕ", "ہاں", "ٹھیک", "صحیح", "جی", "ହଁ", "ଠିକ", "হয়", "हँ", "ᱦᱮᱸ", "ᱴᱷᱤᱠ",
  "آ", "ها", "صحيح", "ٺيڪ", "हय", "ꯍꯣꯌ", "ꯆꯨꯝ", "नंगौ", "गेबें", "आम्", "सम्यक्"];
const NO = ["no", "nope", "wrong", "change", "not", "nahi", "nahin", "illa", "illai", "kaadu", "ledu", "alla", "nai",
  "नहीं", "नही", "गलत", "बदल", "இல்ல", "இல்லை", "தப்பு", "தவறு", "மாத்த", "மாற்ற", "కాదు", "లేదు", "తప్పు", "మార్చ", "ಇಲ್ಲ", "ತಪ್ಪು", "ಬದಲ",
  "അല്ല", "ഇല്ല", "തെറ്റ്", "മാറ്റ", "नाही", "चुक", "ના", "ખોટું", "না", "ভুল", "ਨਹੀਂ", "ਗਲਤ", "نہیں", "غلط", "ନା", "ନାହିଁ", "ଭୁଲ", "ବଦଳ",
  "নহয়", "নাই", "সলা", "होइन", "छैन", "नहि", "ᱵᱟᱝ", "ᱵᱷᱩᱞ", "نہٕ", "نه", "नेईं", "ꯅꯠꯇꯦ", "ꯂꯥꯜ", "ꯍꯣꯡ", "नङा", "गोरोन्थि", "सोलाय", "परिवर्त"];
const REPEAT = ["again", "repeat", "once more", "மறுபடி", "மீண்டும்", "திரும்ப", "फिर", "दोबारा", "దోబారా", "మళ్ళీ", "మళ్లీ", "ಮತ್ತೆ", "ಇನ್ನೊಮ್ಮೆ", "ഒന്നുകൂടി", "വീണ്ടും",
  "पुन्हा", "ફરી", "আবার", "ਫੇਰ", "دوبارہ", "ପୁଣି", "আকৌ", "फेरि", "ᱫᱚᱦᱲᱟ", "بیٛیہِ", "وري", "फी", "परत", "ꯑꯃꯨꯛ", "फिन", "पुनः"];
const SLOWER = ["slow", "slower", "slowly", "மெதுவா", "மெதுவாக", "धीरे", "నెమ్మదిగా", "ಮೆಲ್ಲಗೆ", "ನಿಧಾನ", "പതുക്കെ", "हळू", "ધીમે", "আস্তে", "ਹੌਲੀ", "آہستہ",
  "ଧୀରେ", "লাহে", "बिस्तारै", "ᱫᱷᱤᱨᱮ", "آہِستہٕ", "آهستي", "हौले", "सवकास", "ꯇꯞꯅ", "लासै", "मन्दं", "मन्दम्"];
const STAFF = ["staff", "help", "nurse", "ஊழியர்", "உதவி", "स्टाफ", "स्टाफ़", "मदद", "సిబ్బంది", "సహాయం", "ಸಿಬ್ಬಂದಿ", "ಸಹಾಯ", "സ്റ്റാഫ്", "സഹായം", "મદદ",
  "স্টাফ", "সাহায্য", "ਸਟਾਫ਼", "ਮਦਦ", "اسٹاف", "مدد", "ଷ୍ଟାଫ୍", "ସାହାଯ୍ୟ", "ষ্টাফ", "সহায়", "ᱥᱴᱟᱯᱷ", "ᱜᱚᱲᱚ", "ꯁ꯭ꯇꯥꯐ", "ꯃꯇꯦꯡ", "साहाय्य", "मदति"];

const norm = (s: string) => s.toLowerCase().replace(/[.,!?।॥۔᱾꯫'"“”]/g, " ").replace(/\s+/g, " ").trim();
const hasWord = (text: string, w: string) => {
  const t = norm(text);
  // Latin words need a boundary ("no" must not match "know"); other scripts are matched as substrings.
  return /^[a-z' ]+$/.test(w) ? new RegExp(`(^|\\s)${w.replace(/'/g, "'?")}(\\s|$)`).test(t) : t.includes(w);
};
const any = (text: string, words: string[]) => words.some((w) => hasWord(text, w));

/** Which language the patient named, if any. "detected" is a server-detected language code. */
export function languageFromSpeech(text: string, detected?: string | null): Lang | null {
  for (const code of LANG_CODES) if (any(text, LANG_NAMES[code])) return code;
  if (detected && (LANG_CODES as readonly string[]).includes(detected) && detected !== "en") return detected as Lang;
  return null;
}

export function yesNo(text: string): "yes" | "no" | null {
  if (any(text, NO)) return "no";
  if (any(text, YES)) return "yes";
  return null;
}

export function command(text: string): "repeat" | "slower" | "staff" | null {
  if (any(text, STAFF)) return "staff";
  if (any(text, SLOWER)) return "slower";
  if (any(text, REPEAT)) return "repeat";
  return null;
}
