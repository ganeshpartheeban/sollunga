import { describe, expect, it } from "vitest";
import { command, languageFromSpeech, yesNo } from "@/lib/voicewords";

describe("yesNo", () => {
  it("treats 'not correct' as no in every script", () => {
    expect(yesNo("ঠিক নয়", "bn")).toBe("no");
    expect(yesNo("ଠିକ ନୁହେଁ", "or")).toBe("no");
    expect(yesNo("ಸರಿ ಅಲ್ಲ", "kn")).toBe("no");
    expect(yesNo("બરાબર નથી", "gu")).toBe("no");
    expect(yesNo("ठीक नहीं", "hi")).toBe("no");
    expect(yesNo("இல்லை தப்பு", "ta")).toBe("no");
    expect(yesNo("no that's wrong", "en")).toBe("no");
  });
  it("accepts yes with suffixes and plain forms", () => {
    expect(yesNo("சரிதான்", "ta")).toBe("yes");
    expect(yesNo("ஆமா சரி", "ta")).toBe("yes");
    expect(yesNo("అవును", "te")).toBe("yes");
    expect(yesNo("yes correct", "en")).toBe("yes");
    expect(yesNo("हो", "mr")).toBe("yes");
  });
  it("does not hear yes inside unrelated words", () => {
    expect(yesNo("मेरा नाम सुरेश होना चाहिए", "hi")).toBeNull();
    expect(yesNo("I don't know", "en")).toBeNull();
    expect(yesNo("ha", "ta")).toBeNull();
    expect(yesNo("ha", "gu")).toBe("yes");
  });
});

describe("languageFromSpeech", () => {
  it("hears language names in script, in English and with suffixes", () => {
    expect(languageFromSpeech("தமிழ்")).toBe("ta");
    expect(languageFromSpeech("தமிழில்")).toBe("ta");
    expect(languageFromSpeech("I speak Tamil")).toBe("ta");
    expect(languageFromSpeech("canada")).toBe("kn");
    expect(languageFromSpeech("hindi mein bolo")).toBe("hi");
    expect(languageFromSpeech("hello there")).toBeNull();
  });
});

describe("command", () => {
  it("hears slower, again and staff", () => {
    expect(command("please say it slower")).toBe("slower");
    expect(command("மீண்டும்")).toBe("repeat");
    expect(command("உதவி")).toBe("staff");
    expect(command("thank you")).toBeNull();
  });
});
