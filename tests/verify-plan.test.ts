import { describe, expect, it } from "vitest";
import { verifyPlan, type RawPlan } from "@/lib/server/extract";

const transcript =
  "मैं doctor हूँ। इनको high blood pressure है। Amlodipine 5 mg रात को 30 days के लिए। Telmisartan 40 mg सुबह खाने के बाद 30 days। 1 महीने बाद दिखाने आइए।";
const english =
  "I am a doctor. He has high blood pressure. Amlodipine five milligrams at night for thirty days. Telmisartan forty milligrams in the morning after food for thirty days. Come for a check-up after one month.";

let n = 0;
const ids = () => `m${++n}`;

const base: RawPlan = {
  is_consultation: true,
  speaker: "doctor",
  speaker_quote: "मैं doctor हूँ",
  for_whom: "self",
  for_whom_quote: null,
  problem: "high blood pressure",
  problem_local: "हाई ब्लड प्रेशर",
  problem_quote: "high blood pressure",
  medicines: [
    {
      name: "Amlodipine",
      name_quote: "Amlodipine 5 mg",
      strength: "5 mg",
      strength_quote: "Amlodipine 5 mg",
      timing: ["night"],
      timing_quote: "रात को",
      // The AI added this, but nobody said "after food" for Amlodipine.
      food: "after_food",
      food_quote: "Amlodipine 5 mg रात को",
      days: 30,
      days_quote: "30 days के लिए",
    },
  ],
  next_step: "come back after 1 month",
  next_step_local: "1 महीने बाद दिखाने आइए",
  next_step_quote: "1 महीने बाद दिखाने आइए",
};

describe("verifyPlan", () => {
  it("keeps values that are backed by the transcript", () => {
    const { plan } = verifyPlan(base, [transcript, english], ids);
    expect(plan.speaker).toBe("doctor");
    expect(plan.problem).toBe("high blood pressure");
    const m = plan.medicines[0];
    expect(m.strength).toBe("5 mg");
    expect(m.timing).toEqual(["night"]);
    expect(m.days).toBe(30);
    expect(m.nameStatus).toBe("unverified");
  });

  it("drops an invented food instruction", () => {
    const { plan, dropped } = verifyPlan(base, [transcript, english], ids);
    expect(plan.medicines[0].food).toBeNull();
    expect(dropped).toContain("medicines[0].food");
  });

  it("normalises units like 'milligram' to 'mg'", () => {
    const raw = structuredClone(base);
    raw.medicines[0].strength = "5 milligram";
    expect(verifyPlan(raw, [transcript, english], ids).plan.medicines[0].strength).toBe("5 mg");
  });

  it("drops a dose whose number was never said", () => {
    const raw = structuredClone(base);
    raw.medicines[0].strength = "10 mg";
    const { plan } = verifyPlan(raw, [transcript, english], ids);
    expect(plan.medicines[0].strength).toBeNull();
  });

  it("never labels the speaker as doctor without them saying so", () => {
    const raw = structuredClone(base);
    raw.speaker_quote = "high blood pressure";
    expect(verifyPlan(raw, [transcript, english], ids).plan.speaker).toBe("unknown");
    raw.speaker_quote = "I am the doctor"; // not in the transcript
    expect(verifyPlan(raw, [transcript, english], ids).plan.speaker).toBe("unknown");
  });

  it("marks a medicine as unclear when its name cannot be found in what was said", () => {
    const raw = structuredClone(base);
    raw.medicines[0].name = "Amlodipin";
    raw.medicines[0].name_quote = "Amlodipin 5mg tablet";
    expect(verifyPlan(raw, [transcript, english], ids).plan.medicines[0].nameStatus).toBe("unclear");
  });

  it("returns no medicines when the speech was not a consultation", () => {
    const raw = { ...structuredClone(base), is_consultation: false };
    expect(verifyPlan(raw, [transcript, english], ids).plan.medicines).toHaveLength(0);
  });

  it("defaults to 'self' unless someone else is named in the speech", () => {
    const raw = { ...structuredClone(base), for_whom: "mother", for_whom_quote: "this is for my mother" };
    expect(verifyPlan(raw, [transcript, english], ids).plan.forWhom).toBe("self");
    const said = verifyPlan(raw, ["this is for my mother. " + transcript, english], ids);
    expect(said.plan.forWhom).toBe("mother");
  });
});
