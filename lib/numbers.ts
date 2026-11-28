// Turns spoken numbers ("forty", "twenty five", "a week") into digits so the keyless
// prescription parser and the intake fallback can read what recognition returns.
const ONES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

export function wordsToDigits(text: string): string {
  let t = text.replace(/\ba week\b/gi, "7 days").replace(/\btwo weeks\b/gi, "14 days").replace(/\bfortnight\b/gi, "14 days").replace(/\ba month\b/gi, "30 days");
  t = t.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]?(one|two|three|four|five|six|seven|eight|nine)?\b/gi, (_, a, b) =>
    String(TENS[a.toLowerCase()] + (b ? ONES[b.toLowerCase()] : 0)));
  t = t.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\s+(hundred)\b/gi, (_, a) => String(ONES[a.toLowerCase()] * 100));
  t = t.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\b/gi, (m) => String(ONES[m.toLowerCase()]));
  return t;
}

export function firstNumber(text: string): number | null {
  const m = wordsToDigits(text).match(/\d+/);
  return m ? parseInt(m[0], 10) : null;
}
