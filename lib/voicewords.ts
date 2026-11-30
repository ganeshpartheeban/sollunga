import { LANG_CODES, type Lang } from "./types";

// Words the hands-free loop listens for. Lists are global across languages: a Tamil speaker
// will not say the Hindi "नहीं", so cross-language false matches are not a practical problem,
// and English words ("yes", "slower") work in every language. Latin words match whole words;
// words in other scripts match the start of a spoken word, which allows the usual suffixes
// ("சரிதான்", "தமிழில்") but not a hit in the middle of an unrelated word.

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
// Short words that are only "yes" in one language and the start of ordinary words elsewhere.
const YES_ONLY_IN: Record<string, Lang[]> = { "हो": ["mr"], "होय": ["mr"], "ha": ["gu", "mr", "hi"], "آ": ["ks"], "ها": ["sd"] };
const NO = ["no", "nope", "wrong", "change", "not", "nahi", "nahin", "illa", "illai", "kaadu", "ledu", "alla", "nai", "nathi", "nako",
  "नहीं", "नही", "नई", "गलत", "बदल", "இல்ல", "இல்லை", "தப்பு", "தவறு", "மாத்த", "மாற்ற", "కాదు", "లేదు", "తప్పు", "మార్చ", "ಇಲ್ಲ", "ಅಲ್ಲ", "ತಪ್ಪು", "ಬದಲ",
  "അല്ല", "ഇല്ല", "തെറ്റ്", "മാറ്റ", "नाही", "नको", "चुक", "ના", "નથી", "નહીં", "ખોટું", "না", "নয়", "নয়", "ভুল", "ਨਹੀਂ", "ਗਲਤ", "نہیں", "غلط", "ନା", "ନାହିଁ", "ନୁହେଁ", "ଭୁଲ", "ବଦଳ",
  "নহয়", "নাই", "সলা", "होइन", "छैन", "नहि", "ᱵᱟᱝ", "ᱵᱷᱩᱞ", "نہٕ", "نه", "नेईं", "ꯅꯠꯇꯦ", "ꯂꯥꯜ", "ꯍꯣꯡ", "नङा", "गोरोन्थि", "सोलाय", "परिवर्त"];
const REPEAT = ["again", "repeat", "once more", "மறுபடி", "மீண்டும்", "திரும்ப", "फिर", "दोबारा", "దోబారా", "మళ్ళీ", "మళ్లీ", "ಮತ್ತೆ", "ಇನ್ನೊಮ್ಮೆ", "ഒന്നുകൂടി", "വീണ്ടും",
  "पुन्हा", "ફરી", "আবার", "ਫੇਰ", "دوبارہ", "ପୁଣି", "আকৌ", "फेरि", "ᱫᱚᱦᱲᱟ", "بیٛیہِ", "وري", "फी", "परत", "ꯑꯃꯨꯛ", "फिन", "पुनः"];
const SLOWER = ["slow", "slower", "slowly", "மெதுவா", "மெதுவாக", "धीरे", "నెమ్మదిగా", "ಮೆಲ್ಲಗೆ", "ನಿಧಾನ", "പതുക്കെ", "हळू", "ધીમે", "আস্তে", "ਹੌਲੀ", "آہستہ",
  "ଧୀରେ", "লাহে", "बिस्तारै", "ᱫᱷᱤᱨᱮ", "آہِستہٕ", "آهستي", "हौले", "सवकास", "ꯇꯞꯅ", "लासै", "मन्दं", "मन्दम्"];
const STAFF = ["staff", "help", "nurse", "ஊழியர்", "உதவி", "स्टाफ", "स्टाफ़", "मदद", "సిబ్బంది", "సహాయం", "ಸಿಬ್ಬಂದಿ", "ಸಹಾಯ", "സ്റ്റാഫ്", "സഹായം", "મદદ",
  "স্টাফ", "সাহায্য", "ਸਟਾਫ਼", "ਮਦਦ", "اسٹاف", "مدد", "ଷ୍ଟାଫ୍", "ସାହାଯ୍ୟ", "ষ্টাফ", "সহায়", "ᱥᱴᱟᱯᱷ", "ᱜᱚᱲᱚ", "ꯁ꯭ꯇꯥꯐ", "ꯃꯇꯦꯡ", "साहाय्य", "मदति"];

const norm = (s: string) => s.toLowerCase().replace(/[.,!?।॥۔᱾꯫'"“”]/g, " ").replace(/\s+/g, " ").trim();
const isLatin = (w: string) => /^[a-z' ]+$/.test(w);
// A final virama (the "no vowel" sign) disappears when a suffix is added: தமிழ் → தமிழில்.
const VIRAMA = /[्্੍્୍்్್്]$/;
const hasWord = (text: string, w: string) => {
  const t = norm(text);
  if (isLatin(w)) return new RegExp(`(^|\\s)${w.replace(/'/g, "'?")}(\\s|$)`).test(t);
  if (w.includes(" ")) return t.includes(w);
  const stem = w.replace(VIRAMA, "");
  return t.split(" ").some((tok) => tok.startsWith(w) || (stem !== w && tok.startsWith(stem)));
};
const any = (text: string, words: string[], lang?: Lang) =>
  words.some((w) => (!(w in YES_ONLY_IN) || !lang || YES_ONLY_IN[w].includes(lang)) && hasWord(text, w));

/** Which language the patient named, if any. */
export function languageFromSpeech(text: string): Lang | null {
  for (const code of LANG_CODES) if (any(text, LANG_NAMES[code])) return code;
  return null;
}

/** "No" wins over "yes": "ठीक नहीं" and "சரி இல்லை" mean no. */
export function yesNo(text: string, lang?: Lang): "yes" | "no" | null {
  if (any(text, NO)) return "no";
  if (any(text, YES, lang)) return "yes";
  return null;
}

export function command(text: string): "repeat" | "slower" | "staff" | null {
  if (any(text, STAFF)) return "staff";
  if (any(text, SLOWER)) return "slower";
  if (any(text, REPEAT)) return "repeat";
  return null;
}
