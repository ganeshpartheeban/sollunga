import type { RedFlag } from "./types";

// Words that put a red banner on the reception screen. The banner quotes the patient;
// it is not a diagnosis and the app never says what the words mean.
// Patterns cover English and the twelve languages the browser can listen in, plus Odia and
// Assamese. With a model key the English story is also scanned, which covers every language.
const PATTERNS: { label: string; re: RegExp }[] = [
  {
    label: "chest pain",
    re: new RegExp([
      "chest\\s*pain",
      "நெஞ்சு\\s*வலி|மார்பு\\s*வலி|நெஞ்ச(ு|ி)ல\\s*வலி",
      "सीने\\s*में\\s*दर्द|छाती\\s*में\\s*दर्द|छाती\\s*दुख",
      "ఛాతీ(లో)?\\s*నొప్పి|గుండె\\s*నొప్పి",
      "ಎದೆ(ಯಲ್ಲಿ)?\\s*ನೋವು",
      "നെഞ്ച(ിൽ|്)?\\s*വേദന|നെഞ്ചുവേദന",
      "छातीत\\s*(दुख|वेदना)",
      "છાતી(માં)?\\s*દુખ",
      "বুক(ে|ের)?\\s*ব্যথা",
      "ਛਾਤੀ\\s*(ਵਿੱਚ|ਚ)?\\s*ਦਰਦ",
      "سینے\\s*میں\\s*درد|سینہ\\s*درد",
      "ଛାତି(ରେ)?\\s*(ଯନ୍ତ୍ରଣା|ବ୍ୟଥା)",
      "বুকু(ৰ|ত)\\s*বিষ",
    ].join("|"), "i"),
  },
  {
    label: "breathlessness",
    re: new RegExp([
      "breathless|can'?t breathe|short(ness)? of breath",
      "மூச்சு\\s*(திணற|வாங்க|விட முடிய)|மூச்ச(ு|ி)\\s*வாங்குது",
      "साँस\\s*(नहीं|फूल|लेने में)|सांस\\s*(नहीं|फूल|लेने में)|सास\\s*(फेर्न|फुल|लिन)",
      "ఊపిరి\\s*(ఆడ|అంద|తీసుకో)|శ్వాస\\s*(ఆడ|అంద)|ఆయాసం",
      "ಉಸಿರಾಟ(ದ)?\\s*(ತೊಂದರೆ|ಕಷ್ಟ)|ಉಸಿರು\\s*(ಬರ|ಕಟ್ಟ|ಆಡ)|ಏದುಸಿರು",
      "ശ്വാസം\\s*(മുട്ട|കിട്ട|എടുക്ക|വലിക്ക)|ശ്വാസംമുട്ട|ശ്വാസതടസ്സം|കിതപ്പ്",
      "श्वास\\s*(घ्यायला|घेता|लागत)|दम\\s*लाग|धाप\\s*लाग",
      "શ્વાસ\\s*(લેવામાં|ચડ|ચઢ|નથી)|હાંફ",
      "শ্বাসকষ্ট|শ্বাস\\s*(নিতে|কষ্ট)|দম\\s*(বন্ধ|আটক)|হাঁপ",
      "ਸਾਹ\\s*(ਲੈਣ|ਚੜ੍ਹ|ਨਹੀਂ|ਫੁੱਲ)",
      "سانس\\s*(لینے|پھول|نہیں|چڑھ)",
      "ନିଶ୍ୱାସ\\s*(ନେବା|ନେଇ|ବନ୍ଦ)|ଶ୍ୱାସ\\s*(କଷ୍ଟ|ନେବା|ବନ୍ଦ)",
      "উশাহ\\s*(ল'ব|লোৱা|বন্ধ)",
    ].join("|"), "i"),
  },
  {
    label: "heavy bleeding",
    re: new RegExp([
      "heavy bleeding|bleeding a lot",
      "ரத்தம்\\s*(நிறைய|ரொம்ப|போகுது)|இரத்தப்\\s*போக்கு|ரத்தப்\\s*போக்கு",
      "बहुत\\s*खून|खून\\s*(बह|बहुत)|धेरै\\s*रगत|रगत\\s*(धेरै|बग)",
      "రక్తం\\s*(ఎక్కువ|బాగా|పోతు|కారు)|రక్తస్రావం",
      "ರಕ್ತ\\s*(ಹೆಚ್ಚು|ತುಂಬಾ|ಹೋಗ|ಬರ)|ರಕ್ತಸ್ರಾವ",
      "രക്തം\\s*(കൂടുതൽ|ഒരുപാട്|പോകു|വരു)|രക്തസ്രാവം",
      "खूप\\s*रक्त|रक्त\\s*(खूप|जात|वाहत)|रक्तस्राव",
      "બહુ\\s*લોહી|લોહી\\s*(બહુ|વહ|નીકળ|જાય)|રક્તસ્રાવ",
      "অনেক\\s*রক্ত|রক্ত\\s*(অনেক|বেশি|পড়|যাচ্ছ|বের)|রক্তপাত|রক্তক্ষরণ",
      "ਬਹੁਤ\\s*ਖੂਨ|ਖੂਨ\\s*(ਬਹੁਤ|ਵਗ|ਵਹਿ|ਨਿਕਲ)",
      "بہت\\s*خون|خون\\s*(بہت|بہہ|نکل)",
      "ବହୁତ\\s*ରକ୍ତ|ରକ୍ତ\\s*(ବହୁତ|ବାହାର|ଝର|ପଡ଼)|ରକ୍ତସ୍ରାବ",
      "বহুত\\s*তেজ|তেজ\\s*(বহুত|ওল|বৈ)",
    ].join("|"), "i"),
  },
  {
    label: "fainting",
    re: new RegExp([
      "faint|passed out|collapsed",
      "மயக்கம்|மயங்கி",
      "बेहोश|चक्कर\\s*आकर\\s*गिर|बेहोस|मूर्छा",
      "స్పృహ\\s*(తప్ప|పో|లేదు)|కళ్ళు\\s*తిరిగి",
      "ಮೂರ್ಛೆ|ಪ್ರಜ್ಞೆ\\s*(ತಪ್ಪ|ಇಲ್ಲ)|ತಲೆ\\s*ತಿರುಗಿ\\s*ಬಿದ್ದ",
      "ബോധം\\s*(പോയ|ഇല്ല|കെട്ട)|ബോധക്ഷയം|തലകറങ്ങി\\s*വീണ|മയങ്ങി\\s*വീണ",
      "बेशुद्ध|चक्कर\\s*येऊन\\s*पड|शुद्ध\\s*हरप",
      "બેભાન|ચક્કર\\s*આવીને\\s*પડ",
      "অজ্ঞান|বেহুঁশ|মাথা\\s*ঘুরে\\s*পড়|জ্ঞান\\s*হারা",
      "ਬੇਹੋਸ਼|ਚੱਕਰ\\s*(ਆ|ਖਾ)\\s*ਕੇ\\s*ਡਿੱਗ",
      "بے\\s*ہوش|بیہوش|چکر\\s*آ\\s*کر\\s*گر",
      "ଅଚେତ|ମୂର୍ଚ୍ଛା|ମୁଣ୍ଡ\\s*ବୁଲାଇ\\s*ପଡ଼",
      "অচেতন|মূৰ্চ্ছা|মূৰ\\s*ঘূৰি\\s*পৰ",
    ].join("|"), "i"),
  },
  {
    label: "fits",
    re: new RegExp([
      "\\bfits?\\b|seizure|convulsion",
      "வலிப்பு",
      "दौरा|दौरे|मिर्गी|छारे\\s*रोग",
      "ఫిట్స్|మూర్ఛ\\s*వ్యాధి",
      "ಫಿಟ್ಸ್|ಮೂರ್ಛೆ\\s*ರೋಗ|ಅಪಸ್ಮಾರ",
      "ഫിറ്റ്സ്|അപസ്മാരം|ജന്നി|ചുഴലി",
      "फिट्स|फीट|झटके|आकडी|फेफरे",
      "ખેંચ|આંચકી|ફીટ|વાઈ",
      "খিঁচুনি|মৃগী|ফিট",
      "ਦੌਰ(ਾ|ੇ)|ਮਿਰਗੀ|ਫਿੱਟ",
      "دورہ|دورے|مرگی|فٹس",
      "ମୃଗୀ|ଖିଞ୍ଚ|ଫିଟ୍",
    ].join("|"), "i"),
  },
];

// Negation right before (English, Hindi) or right after (most Indian languages) the words.
const NEG_BEFORE = /(^|\s)(no|not|never|without|नहीं|कोई)\s*$/i;
// Indian languages put the negation at the end of the clause right after the words.
const NEG_AFTER = /^\s*(இல்ல|இல்லை|नहीं|नहि|नाही|छैन|లేదు|ఇల్ల|ಇಲ್ಲ|ഇല്ല|નથી|নেই|নাই|না|ਨਹੀਂ|نہیں|ناهي|ନାହିଁ)/i;
// English "not" only negates when it ends the thought: "chest pain not stopping" is still a flag.
const NEG_AFTER_EN = /^\s*not(?=\s*(?:[.,!?;]|at all|any ?more|anymore|now|today|$))/i;

export function findRedFlags(text: string): RedFlag[] {
  const out: RedFlag[] = [];
  for (const p of PATTERNS) {
    // Every mention is checked: "no chest pain yesterday, but chest pain again today" is a flag.
    for (const m of text.matchAll(new RegExp(p.re.source, "gi"))) {
      const i = m.index ?? 0;
      // "no chest pain" / "வலிப்பு இல்ல" / "दौरा नहीं" is not a flag.
      const before = text.slice(Math.max(0, i - 12), i), after = text.slice(i + m[0].length, i + m[0].length + 40);
      if (NEG_BEFORE.test(before) || NEG_AFTER.test(after) || NEG_AFTER_EN.test(after)) continue;
      // Expand to word boundaries so Indic letters are never cut mid-character.
      let a = Math.max(0, i - 25); while (a > 0 && !/\s/.test(text[a - 1])) a--;
      let b = Math.min(text.length, i + m[0].length + 25); while (b < text.length && !/\s/.test(text[b])) b++;
      const quote = text.slice(a, b).trim();
      out.push({ label: p.label, quote: (a > 0 ? "…" : "") + quote + (b < text.length ? "…" : "") });
      break;
    }
  }
  return out;
}
