import type { FieldKey, Lang, TimeOfDay } from "./types";

export const LANGS: { code: Lang; label: string; speech: string; tts: string }[] = [
  { code: "ta", label: "தமிழ்", speech: "ta-IN", tts: "ta" },
  { code: "hi", label: "हिन्दी", speech: "hi-IN", tts: "hi" },
  { code: "en", label: "English", speech: "en-IN", tts: "en" },
];

export const langMeta = (l: Lang) => LANGS.find((x) => x.code === l)!;

type Strings = {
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
  confirmQ: string;
  yes: string;
  fix: string;
  fixPrompt: string;
  tokenIs: (n: number) => string;
  pleaseSit: string;
  goToRoom: (t: number, r: number) => string;
  imWithDoctor: string;
  doctorAsks: string;
  answerHint: string;
  waitDoctor: string;
  summaryIntro: string;
  times: Record<TimeOfDay, string>;
  beforeFood: string;
  afterFood: string;
  anyFood: string;
  days: (n: number) => string;
  returnOn: (d: string) => string;
  repeat: string;
  slower: string;
  showPharmacy: string;
  medsReady: string;
  translationMissing: string;
  questions: Record<FieldKey, string>;
  digitByDigit: string;
  startOver: string;
};

export const STRINGS: Record<Lang, Strings> = {
  ta: {
    intro: "உங்க பேரு, வயசு, என்ன பிரச்சனைன்னு சொல்லுங்க.",
    hold: "அழுத்திப் பேசுங்க",
    listening: "கேட்டுக்கிட்டு இருக்கேன்…",
    processing: "ஒரு நிமிஷம்…",
    didntCatch: "புரியல. இன்னொரு தடவை சொல்லுங்க.",
    callStaff: "ஊழியரை அழைக்க",
    staffComing: "ஊழியர் வந்து உதவுவாங்க. கொஞ்சம் இருங்க.",
    typeHint: "அல்லது இங்கே Flow மூலமா பேசி டைப் பண்ணுங்க",
    send: "அனுப்பு",
    noSpeech: "இந்த browser-ல வாய்ஸ் இல்ல. கீழே இருக்கிற பெட்டியில பேசி டைப் பண்ணுங்க.",
    confirmQ: "சரியா?",
    yes: "ஆமா, சரி",
    fix: "இல்ல, மாத்தணும்",
    fixPrompt: "எது தப்பு? சரியானதைச் சொல்லுங்க.",
    tokenIs: (n) => `உங்க டோக்கன் ${n}.`,
    pleaseSit: "உட்காருங்க. நீங்க உள்ள போறதுக்கு முன்னாடி டாக்டர் உங்க கதையைப் படிப்பார்.",
    goToRoom: (t, r) => `டோக்கன் ${t}, அறை ${r}-க்கு போங்க.`,
    imWithDoctor: "நான் டாக்டர் கிட்ட வந்துட்டேன்",
    doctorAsks: "டாக்டர் கேட்கிறார்",
    answerHint: "பதில் சொல்ல அழுத்துங்க",
    waitDoctor: "டாக்டர் பேசறதுக்காக காத்திருங்க…",
    summaryIntro: "டாக்டர் சொன்னது",
    times: { morning: "காலை", afternoon: "மதியம்", night: "இரவு" },
    beforeFood: "சாப்பாட்டுக்கு முன்னாடி",
    afterFood: "சாப்பாட்டுக்கு அப்புறம்",
    anyFood: "",
    days: (n) => `${n} நாள்`,
    returnOn: (d) => `${d} அன்று திரும்ப வாங்க.`,
    repeat: "மறுபடி சொல்லு",
    slower: "புரியல, மெதுவா சொல்லு",
    showPharmacy: "மருந்துக் கடையில இந்த டோக்கனைக் காட்டுங்க",
    medsReady: "உங்க மருந்து தயார். மருந்துக் கடையில வாங்கிக்கோங்க.",
    translationMissing: "(மொழிபெயர்ப்பு இல்ல – key not set)",
    questions: {
      name: "உங்க பேரு என்ன?",
      age: "வயசு எவ்வளவு?",
      sex: "ஆணா, பெண்ணா?",
      phone: "ஃபோன் நம்பர் சொல்லுங்க.",
      area: "எந்த ஏரியால இருக்கீங்க?",
      complaint: "என்ன பிரச்சனை?",
      since: "எத்தனை நாளா இருக்கு?",
      conditions: "சுகர், பிபி மாதிரி வேற ஏதாவது இருக்கா?",
      medicines: "இப்போ ஏதாவது மாத்திரை சாப்பிடறீங்களா?",
      allergies: "ஏதாவது மருந்து ஒத்துக்காதா?",
    },
    digitByDigit: "ஒவ்வொரு எண்ணா மெதுவா சொல்லுங்க.",
    startOver: "புதுசா ஆரம்பிக்க",
  },
  hi: {
    intro: "अपना नाम, उम्र और क्या तकलीफ़ है, बताइए।",
    hold: "दबाकर बोलिए",
    listening: "सुन रहा हूँ…",
    processing: "एक मिनट…",
    didntCatch: "समझ नहीं आया। फिर से बोलिए।",
    callStaff: "स्टाफ़ को बुलाएँ",
    staffComing: "स्टाफ़ आकर मदद करेगा। थोड़ा रुकिए।",
    typeHint: "या यहाँ Flow से बोलकर टाइप करें",
    send: "भेजें",
    noSpeech: "इस browser में आवाज़ नहीं है। नीचे बॉक्स में बोलकर टाइप करें।",
    confirmQ: "सही है?",
    yes: "हाँ, सही है",
    fix: "नहीं, बदलना है",
    fixPrompt: "क्या गलत है? सही बात बताइए।",
    tokenIs: (n) => `आपका टोकन ${n} है।`,
    pleaseSit: "बैठिए। अंदर जाने से पहले डॉक्टर आपकी बात पढ़ लेंगे।",
    goToRoom: (t, r) => `टोकन ${t}, कमरा ${r} में जाइए।`,
    imWithDoctor: "मैं डॉक्टर के पास आ गया",
    doctorAsks: "डॉक्टर पूछ रहे हैं",
    answerHint: "जवाब देने के लिए दबाइए",
    waitDoctor: "डॉक्टर के बोलने का इंतज़ार…",
    summaryIntro: "डॉक्टर ने कहा",
    times: { morning: "सुबह", afternoon: "दोपहर", night: "रात" },
    beforeFood: "खाने से पहले",
    afterFood: "खाने के बाद",
    anyFood: "",
    days: (n) => `${n} दिन`,
    returnOn: (d) => `${d} को वापस आइए।`,
    repeat: "फिर से बोलो",
    slower: "समझ नहीं आया, धीरे बोलो",
    showPharmacy: "दवा की दुकान पर यह टोकन दिखाइए",
    medsReady: "आपकी दवा तैयार है। दवा की दुकान से ले लीजिए।",
    translationMissing: "(अनुवाद नहीं – key not set)",
    questions: {
      name: "आपका नाम क्या है?",
      age: "उम्र कितनी है?",
      sex: "पुरुष या महिला?",
      phone: "फ़ोन नंबर बताइए।",
      area: "किस इलाके में रहते हैं?",
      complaint: "क्या तकलीफ़ है?",
      since: "कितने दिन से है?",
      conditions: "शुगर, बीपी जैसी कोई और बीमारी है?",
      medicines: "अभी कोई दवा चल रही है?",
      allergies: "किसी दवा से एलर्जी है?",
    },
    digitByDigit: "एक-एक अंक धीरे-धीरे बोलिए।",
    startOver: "फिर से शुरू करें",
  },
  en: {
    intro: "Tell me your name, your age and what's troubling you.",
    hold: "Hold to speak",
    listening: "Listening…",
    processing: "One moment…",
    didntCatch: "I didn't catch that. Please say it again.",
    callStaff: "Call staff",
    staffComing: "Staff will come and help. Please wait.",
    typeHint: "or dictate here with Wispr Flow",
    send: "Send",
    noSpeech: "This browser has no voice input. Dictate into the box below.",
    confirmQ: "Correct?",
    yes: "Yes, correct",
    fix: "No, change it",
    fixPrompt: "What's wrong? Say the right thing.",
    tokenIs: (n) => `Your token is ${n}.`,
    pleaseSit: "Please sit. The doctor will read your story before you go in.",
    goToRoom: (t, r) => `Token ${t}, please go to room ${r}.`,
    imWithDoctor: "I'm with the doctor",
    doctorAsks: "The doctor asks",
    answerHint: "Hold to answer",
    waitDoctor: "Waiting for the doctor…",
    summaryIntro: "The doctor said",
    times: { morning: "morning", afternoon: "afternoon", night: "night" },
    beforeFood: "before food",
    afterFood: "after food",
    anyFood: "",
    days: (n) => `${n} days`,
    returnOn: (d) => `Come back on ${d}.`,
    repeat: "Say it again",
    slower: "I didn't understand, say it slower",
    showPharmacy: "Show this token at the pharmacy",
    medsReady: "Your medicines are ready. Collect them at the pharmacy.",
    translationMissing: "(no translation – key not set)",
    questions: {
      name: "What is your name?",
      age: "How old are you?",
      sex: "Male or female?",
      phone: "Say your phone number.",
      area: "Which area do you live in?",
      complaint: "What's troubling you?",
      since: "Since how many days?",
      conditions: "Any other conditions, like sugar or BP?",
      medicines: "Are you taking any medicines now?",
      allergies: "Any medicine that doesn't suit you?",
    },
    digitByDigit: "Say it one digit at a time, slowly.",
    startOver: "Start over",
  },
};

export const FIELD_LABELS: Record<FieldKey, string> = {
  name: "Name", age: "Age", sex: "Sex", phone: "Phone", area: "Area",
  complaint: "Main complaint", since: "Since", conditions: "Existing conditions",
  medicines: "Current medicines", allergies: "Allergies",
};

// Fields worth one short follow-up question, in priority order (at most three are asked).
export const FOLLOWUP_ORDER: FieldKey[] = ["name", "age", "complaint", "since", "phone", "conditions"];
