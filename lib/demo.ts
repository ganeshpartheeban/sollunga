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
];

export const DEMO_DICTATION =
  "Diagnosis gastritis. Pantoprazole 40 milligrams once a day before breakfast for 7 days. Avoid spicy food. Review in a week.";

export function findDemo(story: string): DemoStory | undefined {
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  return DEMO_STORIES.find((d) => norm(d.story) === norm(story));
}
