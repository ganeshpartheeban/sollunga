import type { RedFlag } from "./types";

// Words that put a red banner on the reception screen. The banner quotes the patient;
// it is not a diagnosis and the app never says what the words mean.
const PATTERNS: { label: string; re: RegExp }[] = [
  { label: "chest pain", re: /chest\s*pain|நெஞ்சு\s*வலி|மார்பு\s*வலி|நெஞ்ச(ு|ி)ல\s*வலி|सीने\s*में\s*दर्द|छाती\s*में\s*दर्द/i },
  { label: "breathlessness", re: /breathless|can'?t breathe|short(ness)? of breath|மூச்சு\s*(திணற|வாங்க|விட முடிய)|மூச்ச(ு|ி)\s*வாங்குது|साँस\s*(नहीं|फूल|लेने में)|सांस\s*(नहीं|फूल|लेने में)/i },
  { label: "heavy bleeding", re: /heavy bleeding|bleeding a lot|ரத்தம்\s*(நிறைய|ரொம்ப|போகுது)|இரத்தப்\s*போக்கு|ரத்தப்\s*போக்கு|बहुत\s*खून|खून\s*(बह|बहुत)/i },
  { label: "fainting", re: /faint|passed out|collapsed|மயக்கம்|மயங்கி|बेहोश|चक्कर\s*आकर\s*गिर/i },
  { label: "fits", re: /\bfits?\b|seizure|convulsion|வலிப்பு|दौरा|दौरे|मिर्गी/i },
];

export function findRedFlags(text: string): RedFlag[] {
  const out: RedFlag[] = [];
  for (const p of PATTERNS) {
    const m = text.match(p.re);
    if (m) {
      const i = m.index ?? 0;
      // "no chest pain" / "வலிப்பு இல்ல" / "दौरा नहीं" is not a flag.
      const before = text.slice(Math.max(0, i - 12), i), after = text.slice(i + m[0].length, i + m[0].length + 12);
      if (/(^|\s)(no|not|never|without|नहीं)\s*$/i.test(before) || /^\s*(இல்ல|இல்லை|நஹி|नहीं|not)/i.test(after)) continue;
      // Expand to word boundaries so Tamil and Hindi letters are never cut mid-character.
      let a = Math.max(0, i - 25); while (a > 0 && !/\s/.test(text[a - 1])) a--;
      let b = Math.min(text.length, i + m[0].length + 25); while (b < text.length && !/\s/.test(text[b])) b++;
      const quote = text.slice(a, b).trim();
      out.push({ label: p.label, quote: (a > 0 ? "…" : "") + quote + (b < text.length ? "…" : "") });
    }
  }
  return out;
}
