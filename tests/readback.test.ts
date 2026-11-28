import { describe, expect, it } from "vitest";
import { strings } from "@/i18n";
import { en } from "@/i18n/en";
import { LANGUAGE_CODES } from "@/lib/languages";
import type { Plan } from "@/lib/plan";
import { readbackText, reminderText } from "@/lib/readback";

const plan: Plan = {
  forWhom: "self",
  speaker: "doctor",
  problem: "High blood pressure",
  problemLocal: "हाई ब्लड प्रेशर",
  medicines: [
    { id: "a", name: "Amlodipine", strength: "5 mg", timing: ["night"], food: null, days: 30, nameStatus: "verified" },
    { id: "b", name: "Metfornin", strength: null, timing: ["night", "morning"], food: "after_food", days: null, nameStatus: "unclear" },
  ],
  nextStep: "See the doctor in a month",
  nextStepLocal: "एक महीने बाद डॉक्टर को दिखाएँ",
};

describe("readbackText", () => {
  it("follows the fixed shape in English", () => {
    expect(readbackText(plan, "en-IN")).toBe(
      "You have high blood pressure. " +
        "Take Amlodipine 5 milligrams, at night, for 30 days. " +
        "Take Metfornin, strength not said, in the morning and at night, after food, number of days not said. " +
        "The name Metfornin is not clear. Please check it with the doctor or chemist. " +
        "Next: see the doctor in a month. Is this right?",
    );
  });

  it("keeps medicine names in English letters in every language", () => {
    for (const code of LANGUAGE_CODES) {
      const text = readbackText(plan, code);
      expect(text).toContain("Amlodipine");
      expect(text).toContain("Metfornin");
      expect(text).not.toMatch(/\{[a-z]+\}/); // no unfilled placeholders
    }
  });

  it("uses the local wording for the problem in Hindi", () => {
    expect(readbackText(plan, "hi-IN")).toContain("हाई ब्लड प्रेशर");
  });

  it("says there were no medicines rather than staying silent", () => {
    expect(readbackText({ ...plan, medicines: [] }, "en-IN")).toContain("No medicines were said.");
  });

  it("builds a reminder line", () => {
    expect(reminderText(plan.medicines[0], "en-IN")).toBe("Time to take Amlodipine 5 milligrams.");
  });
});

describe("translations", () => {
  it("every language has every key with the same placeholders", () => {
    const ph = (s: string) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(",");
    for (const code of LANGUAGE_CODES) {
      const s = strings(code);
      for (const key of Object.keys(en) as Array<keyof typeof en>) {
        expect(s[key], `${code} ${key}`).toBeTruthy();
        expect(ph(s[key]), `${code} ${key}`).toBe(ph(en[key]));
      }
    }
  });
});
