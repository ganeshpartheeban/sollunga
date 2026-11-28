import type { Fields, Lang } from "./types";

// Sample stories so an evaluator with no keys can walk the whole flow and hear it.
export type DemoStory = { id: string; lang: Lang; title: string; story: string; storyEn: string; fields: Fields; readback: string };

export const DEMO_STORIES: DemoStory[] = [
  {
    id: "murugan",
    lang: "ta",
    title: "Murugan · stomach pain",
    story: "என் பேரு முருகன், வயசு முப்பத்தி நாலு. மூணு நாளா வயிறு வலிக்குது, சாப்பிட்டதும் எரியுது. எனக்கு சுகர் இருக்கு, மெட்ஃபார்மின் சாப்பிடறேன். மதுரைல இருந்து வந்து ஹெப்பாள்ல இருக்கேன். ஃபோன் நம்பர் 98400 12345.",
    storyEn: "My name is Murugan, I am thirty-four. For three days my stomach has been paining, it burns after I eat. I have sugar, I take metformin. I came from Madurai and stay in Hebbal. Phone number 98400 12345.",
    fields: {
      name: "Murugan", age: "34", sex: "Male", phone: "98400 12345", area: "Hebbal",
      complaint: "Stomach pain, burning after eating", since: "3 days", conditions: "Diabetes (sugar)",
      medicines: "Metformin", allergies: null,
    },
    readback: "முருகன், முப்பத்தி நாலு வயசு, மூணு நாளா வயிறு வலி, சுகர் இருக்கு. சரியா?",
  },
  {
    id: "selvi",
    lang: "ta",
    title: "Selvi · chest pain (red flag)",
    story: "நான் செல்வி, வயசு ஐம்பத்தி எட்டு. காலைல இருந்து நெஞ்சு வலிக்குது, மூச்சு வாங்குது. பிபி இருக்கு. யஷ்வந்தபுரா.",
    storyEn: "I am Selvi, fifty-eight. Since morning I have chest pain and I am short of breath. I have BP. Yeshwanthpur.",
    fields: {
      name: "Selvi", age: "58", sex: "Female", phone: null, area: "Yeshwanthpur",
      complaint: "Chest pain and breathlessness", since: "Since this morning", conditions: "High blood pressure",
      medicines: null, allergies: null,
    },
    readback: "செல்வி, ஐம்பத்தி எட்டு வயசு, காலைல இருந்து நெஞ்சு வலி, மூச்சு வாங்குது, பிபி இருக்கு. சரியா?",
  },
  {
    id: "ramesh",
    lang: "hi",
    title: "Ramesh · fever (Hindi)",
    story: "मेरा नाम रमेश है, उम्र चालीस साल। दो दिन से बुखार और बदन दर्द है। कोई और बीमारी नहीं। मैं पटना से हूँ, अभी मराठाहल्ली में रहता हूँ।",
    storyEn: "My name is Ramesh, forty years old. Fever and body pain for two days. No other illness. I am from Patna, now staying in Marathahalli.",
    fields: {
      name: "Ramesh", age: "40", sex: "Male", phone: null, area: "Marathahalli",
      complaint: "Fever and body pain", since: "2 days", conditions: "None", medicines: null, allergies: null,
    },
    readback: "रमेश, चालीस साल, दो दिन से बुखार और बदन दर्द। सही है?",
  },
  {
    id: "lakshmi",
    lang: "kn",
    title: "Lakshmi · knee pain (Kannada)",
    story: "ನನ್ನ ಹೆಸರು ಲಕ್ಷ್ಮಿ, ವಯಸ್ಸು ಅರವತ್ತೆರಡು. ಒಂದು ತಿಂಗಳಿಂದ ಮಂಡಿ ನೋವು, ಮೆಟ್ಟಿಲು ಹತ್ತೋಕೆ ಆಗ್ತಿಲ್ಲ. ಬಿಪಿ ಇದೆ, ಅಮ್ಲೋಡಿಪಿನ್ ತಗೋತಿದ್ದೀನಿ. ಜಯನಗರದಲ್ಲಿ ಇದ್ದೀನಿ.",
    storyEn: "My name is Lakshmi, I am sixty-two. Knee pain for a month, I can't climb stairs. I have BP, I take amlodipine. I live in Jayanagar.",
    fields: {
      name: "Lakshmi", age: "62", sex: "Female", phone: null, area: "Jayanagar",
      complaint: "Knee pain, cannot climb stairs", since: "1 month", conditions: "High blood pressure",
      medicines: "Amlodipine", allergies: null,
    },
    readback: "ಲಕ್ಷ್ಮಿ, ಅರವತ್ತೆರಡು ವರ್ಷ, ಒಂದು ತಿಂಗಳಿಂದ ಮಂಡಿ ನೋವು, ಬಿಪಿ ಇದೆ. ಸರಿನಾ?",
  },
  {
    id: "rahim",
    lang: "bn",
    title: "Rahim · cough and fever (Bengali)",
    story: "আমার নাম রহিম, বয়স আটাশ। পাঁচ দিন ধরে কাশি আর জ্বর, রাতে বেশি হয়। অন্য কোনো অসুখ নেই। মালদা থেকে এসেছি, এখন হোয়াইটফিল্ডে থাকি। ফোন নম্বর 97400 55667।",
    storyEn: "My name is Rahim, twenty-eight. Cough and fever for five days, worse at night. No other illness. I came from Malda, now staying in Whitefield. Phone number 97400 55667.",
    fields: {
      name: "Rahim", age: "28", sex: "Male", phone: "97400 55667", area: "Whitefield",
      complaint: "Cough and fever, worse at night", since: "5 days", conditions: "None", medicines: null, allergies: null,
    },
    readback: "রহিম, আটাশ বছর, পাঁচ দিন ধরে কাশি আর জ্বর। ঠিক আছে?",
  },
  {
    id: "padma",
    lang: "te",
    title: "Padma · breathless (Telugu, red flag)",
    story: "నా పేరు పద్మ, వయసు యాభై ఐదు. రెండు రోజుల నుంచి ఊపిరి ఆడటం లేదు, నడిస్తే ఆయాసం వస్తోంది. షుగర్ ఉంది. హెబ్బాళ్‌లో ఉంటున్నాను.",
    storyEn: "My name is Padma, fifty-five. For two days I can't breathe properly, I get breathless when I walk. I have sugar. I stay in Hebbal.",
    fields: {
      name: "Padma", age: "55", sex: "Female", phone: null, area: "Hebbal",
      complaint: "Breathlessness, worse on walking", since: "2 days", conditions: "Diabetes (sugar)", medicines: null, allergies: null,
    },
    readback: "పద్మ, యాభై ఐదు ఏళ్ళు, రెండు రోజుల నుంచి ఊపిరి ఆడటం లేదు, షుగర్ ఉంది. సరేనా?",
  },
];

export const DEMO_DICTATION =
  "Diagnosis gastritis. Pantoprazole 40 milligrams once a day before breakfast for 7 days. Avoid spicy food. Review in a week.";

export function findDemo(story: string): DemoStory | undefined {
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  return DEMO_STORIES.find((d) => norm(d.story) === norm(story));
}
