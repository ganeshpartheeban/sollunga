import { describe, expect, it } from "vitest";
import { findRedFlags } from "@/lib/redflags";

const labels = (t: string) => findRedFlags(t).map((f) => f.label);

describe("findRedFlags", () => {
  it("flags every un-negated mention", () => {
    expect(labels("chest pain not stopping since morning")).toEqual(["chest pain"]);
    expect(labels("no chest pain yesterday but today chest pain again")).toEqual(["chest pain"]);
    expect(labels("I fainted and I have chest pain")).toEqual(["chest pain", "fainting"]);
  });
  it("skips negated mentions in English and Indian languages", () => {
    expect(labels("no chest pain")).toEqual([]);
    expect(labels("chest pain not.")).toEqual([]);
    expect(labels("chest pain not at all")).toEqual([]);
    expect(labels("நெஞ்சு வலி இல்லை")).toEqual([]);
    expect(labels("दौरा नहीं आया")).toEqual([]);
  });
  it("matches native scripts", () => {
    expect(labels("எனக்கு நெஞ்சு வலி இருக்கு")).toEqual(["chest pain"]);
    expect(labels("मुझे सीने में दर्द है")).toEqual(["chest pain"]);
    expect(labels("ఊపిరి ఆడటం లేదు")).toEqual(["breathlessness"]);
    expect(labels("অনেক রক্ত পড়ছে")).toEqual(["heavy bleeding"]);
  });
  it("quotes the patient's words without cutting letters", () => {
    const [f] = findRedFlags("நேத்து ராத்திரி இருந்து எனக்கு நெஞ்சு வலி இருக்கு, தூக்கம் வரல");
    expect(f.quote).toContain("நெஞ்சு வலி");
    expect(f.quote.startsWith("…") || f.quote.startsWith("நேத்து")).toBe(true);
  });
});
