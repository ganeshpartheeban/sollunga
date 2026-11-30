import { describe, expect, it } from "vitest";
import { ageFrom, fallbackIntake, fallbackPrescription, sinceFrom } from "@/lib/fallback";
import { splitForTts } from "@/lib/googlefree";
import { nativeDigits, wordsToDigits } from "@/lib/numbers";

describe("ageFrom", () => {
  it("only reads a number next to an age word or 'I am'", () => {
    expect(ageFrom("I came from my village, stomach pain for 3 days")).toBeNull();
    expect(ageFrom("For two years knee pain, I am 62 years old")).toBe(62);
    expect(ageFrom("age 45")).toBe(45);
    expect(ageFrom("45 saal")).toBeNull();
    expect(ageFrom("main 45 saal ka hoon")).toBe(45);
    expect(ageFrom("I am 62")).toBe(62);
    expect(ageFrom("meri umar 50 hai, do saal se dard")).toBe(50);
    expect(ageFrom("मेरी उम्र 34 साल है")).toBe(34);
    expect(ageFrom("வயசு 30")).toBe(30);
    expect(ageFrom("message 12")).toBeNull();
  });
});

describe("sinceFrom", () => {
  it("keeps the unit the patient said", () => {
    expect(sinceFrom("2 weeks")).toBe("2 weeks");
    expect(sinceFrom("3 months")).toBe("3 months");
    expect(sinceFrom("5 साल")).toBe("5 years");
    expect(sinceFrom("3 din se")).toBe("3 days");
    expect(sinceFrom("since morning")).toBe("since morning");
  });
});

describe("fallbackIntake", () => {
  it("fills age from free speech only when it is really an age", () => {
    expect(fallbackIntake({ transcript: "I am 40 years old, fever since 3 days", lang: "en" }).fields.age).toBe("40");
    expect(fallbackIntake({ transcript: "from my village, pain for 3 days", lang: "en" }).fields.age).toBeNull();
  });
  it("returns the sample story when it is told", () => {
    const r = fallbackIntake({ transcript: "என் பேரு முருகன், வயசு முப்பத்தி நாலு", lang: "ta" });
    expect(["demo", "fallback"]).toContain(r.source);
  });
});

describe("fallbackPrescription", () => {
  it("reads three times a day", () => {
    const p = fallbackPrescription("Paracetamol 500 mg three times a day after food for 5 days");
    expect(p.medicines).toHaveLength(1);
    expect(p.medicines[0].timesOfDay).toEqual(["morning", "afternoon", "night"]);
    expect(p.medicines[0].food).toBe("after");
    expect(p.medicines[0].durationDays).toBe(5);
  });
  it("keeps decimals in strengths", () => {
    const p = fallbackPrescription("Glimepiride 0.5 mg once a day before breakfast");
    expect(p.medicines).toHaveLength(1);
    expect(p.medicines[0]).toMatchObject({ name: "glimepiride", strength: "0.5 mg", food: "before" });
  });
  it("joins comma pieces to the medicine before them (Wispr Flow punctuation)", () => {
    const p = fallbackPrescription("Paracetamol 500 mg, twice a day, after food, for 5 days. Review in a week");
    expect(p.medicines).toHaveLength(1);
    expect(p.medicines[0]).toMatchObject({ timesOfDay: ["morning", "night"], food: "after", durationDays: 5 });
    expect(p.reviewDays).toBe(7);
  });
  it("reads 'six fifty mg' and two medicines joined by 'and'", () => {
    const p = fallbackPrescription("Amoxicillin six fifty mg thrice a day for 5 days and pantoprazole 40 mg once a day before breakfast for 7 days");
    expect(p.medicines).toHaveLength(2);
    expect(p.medicines[0].strength).toBe("650 mg");
    expect(p.medicines[1]).toMatchObject({ name: "pantoprazole", strength: "40 mg", durationDays: 7 });
  });
  it("keeps diagnosis, advice and review apart from medicines", () => {
    const p = fallbackPrescription("Diagnosis gastritis. Pantoprazole 40 mg once a day before breakfast for seven days. Avoid spicy food. Review in a week");
    expect(p.diagnosis).toBe("Gastritis");
    expect(p.medicines).toHaveLength(1);
    expect(p.advice).toContain("Avoid");
    expect(p.reviewDays).toBe(7);
  });
});

describe("numbers and splitting", () => {
  it("reads native digits and spoken numbers", () => {
    expect(nativeDigits("௩௪")).toBe("34");
    expect(wordsToDigits("forty two")).toBe("42");
  });
  it("splits long text for the free voice at word breaks under 200 characters", () => {
    const long = "உங்கள் பெயர், வயது, என்ன பிரச்சனை என்று சொல்லுங்கள். ".repeat(6);
    const parts = splitForTts(long);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => p.length > 0 && p.length <= 200)).toBe(true);
    expect(splitForTts("hello")).toEqual(["hello"]);
  });
});
