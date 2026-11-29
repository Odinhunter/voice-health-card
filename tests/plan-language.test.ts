import { describe, expect, it } from "vitest";
import { dropLocalForEnglish, hasGaps, inLanguage, languageGaps } from "@/lib/plan-language";
import type { Plan } from "@/lib/plan";

const plan = (over: Partial<Plan>): Plan => ({
  forWhom: "self",
  speaker: "doctor",
  problem: "Fever and cough",
  problemLocal: "बुखार और खांसी",
  medicines: [],
  nextStep: "Come back in a week",
  nextStepLocal: "एक हफ़्ते बाद फिर आएं",
  ...over,
});

describe("which language a text is in", () => {
  it("allows English words inside an Indian-language sentence", () => {
    expect(inLanguage("BP और sugar की दिक्कत", "hi-IN")).toBe(true);
  });

  it("tells Gujarati from Hindi", () => {
    expect(inLanguage("તાવ અને ખાંસી", "hi-IN")).toBe(false);
    expect(inLanguage("તાવ અને ખાંસી", "gu-IN")).toBe(true);
  });

  it("treats any Indian script as not English", () => {
    expect(inLanguage("Fever and खांसी", "en-IN")).toBe(false);
    expect(inLanguage("Fever and cough", "en-IN")).toBe(true);
  });

  it("does not count an English-only text as translated", () => {
    expect(inLanguage("Fever and cough", "ta-IN")).toBe(false);
  });
});

describe("finding fields in the wrong language", () => {
  it("finds nothing when the plan matches the person", () => {
    expect(hasGaps(languageGaps(plan({}), "hi-IN"))).toBe(false);
  });

  it("flags Gujarati wording for a person set to Hindi", () => {
    const gaps = languageGaps(plan({ problemLocal: "તાવ અને ખાંસી" }), "hi-IN");
    expect(gaps.problemLocal).toBe(true);
    expect(gaps.nextStepLocal).toBe(false);
  });

  it("flags a Hindi English-field for a person set to English, and keeps no local wording", () => {
    const p = plan({ problem: "बुखार और खांसी" });
    expect(languageGaps(p, "en-IN").problem).toBe(true);
    expect(languageGaps(p, "en-IN").problemLocal).toBe(false);
    expect(dropLocalForEnglish(p, "en-IN").problemLocal).toBeNull();
  });
});
