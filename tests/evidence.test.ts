import { describe, expect, it } from "vitest";
import {
  isLatinName,
  numbersIn,
  quoteFound,
  supportsDays,
  supportsDoctor,
  supportsFood,
  supportsStrength,
  supportsTiming,
} from "@/lib/evidence";

const transcript = "मैं doctor हूँ। इनको high blood pressure है। Amlodipine 5 mg रात को 30 days के लिए।";
const english = "I am a doctor. She has high blood pressure. Amlodipine five milligrams at night for thirty days.";

describe("quoteFound", () => {
  it("finds exact quotes, ignoring case and punctuation", () => {
    expect(quoteFound("Amlodipine 5 mg रात को", [transcript])).toBe(true);
    expect(quoteFound("amlodipine five milligrams", [transcript, english])).toBe(true);
  });

  it("rejects words that were never said", () => {
    expect(quoteFound("after food", [transcript, english])).toBe(false);
    expect(quoteFound("", [transcript])).toBe(false);
    expect(quoteFound(null, [transcript])).toBe(false);
  });
});

describe("numbersIn", () => {
  it("reads digits, Indian-script digits and number words", () => {
    expect(numbersIn("5 mg")).toContain(5);
    expect(numbersIn("५०० mg")).toContain(500);
    expect(numbersIn("five hundred milligrams")).toContain(500);
    expect(numbersIn("twenty five days")).toContain(25);
    expect(numbersIn("पाँच सौ")).toContain(500);
    expect(numbersIn("0.5 mg")).toContain(0.5);
  });
});

describe("supporting checks", () => {
  it("strength must mention the same number", () => {
    expect(supportsStrength("Amlodipine 5 mg", "5 mg")).toBe(true);
    expect(supportsStrength("Amlodipine five milligrams", "5 mg")).toBe(true);
    expect(supportsStrength("Amlodipine 10 mg", "5 mg")).toBe(false);
  });

  it("days accept numbers, weeks and months", () => {
    expect(supportsDays("for 30 days", 30)).toBe(true);
    expect(supportsDays("for a week", 7)).toBe(true);
    expect(supportsDays("for two weeks", 14)).toBe(true);
    expect(supportsDays("एक महीने तक", 30)).toBe(true);
    expect(supportsDays("for 10 days", 30)).toBe(false);
    expect(supportsDays("at night", 30)).toBe(false);
  });

  it("timing, food and doctor need matching words", () => {
    expect(supportsTiming("रात को")).toBe(true);
    expect(supportsTiming("twice a day")).toBe(true);
    expect(supportsTiming("1-0-1")).toBe(true);
    expect(supportsTiming("Amlodipine 5 mg")).toBe(false);
    expect(supportsFood("खाने के बाद")).toBe(true);
    expect(supportsFood("at night")).toBe(false);
    expect(supportsDoctor("मैं doctor हूँ")).toBe(true);
    expect(supportsDoctor("this is for my mother")).toBe(false);
  });

  it("medicine names must be in English letters", () => {
    expect(isLatinName("Amlodipine")).toBe(true);
    expect(isLatinName("Dolo 650")).toBe(true);
    expect(isLatinName("एम्लोडिपाइन")).toBe(false);
  });
});

describe("Gujarati speech", () => {
  it("backs timings, durations, food and the doctor said in Gujarati", () => {
    expect(supportsTiming("સવારે અને રાત્રે")).toBe(true);
    expect(supportsDays("ત્રણ દિવસ", 3)).toBe(true);
    expect(supportsDays("એક અઠવાડિયું", 7)).toBe(true);
    expect(supportsFood("જમ્યા પછી")).toBe(true);
    expect(supportsDoctor("હું ડૉક્ટર બોલું છું")).toBe(true);
  });

  it("still refuses a number that was not said", () => {
    expect(supportsDays("ત્રણ દિવસ", 5)).toBe(false);
  });
});
