import { describe, expect, it } from "vitest";
import { closestName, nameSimilarity } from "@/lib/match";
import type { Plan } from "@/lib/plan";
import { applyRevision, type RawRevision } from "@/lib/server/revise";

const plan: Plan = {
  forWhom: "self",
  speaker: "doctor",
  problem: "High blood pressure",
  problemLocal: null,
  medicines: [
    { id: "a", name: "Amlodipine", strength: "5 mg", timing: ["night"], food: null, days: 30, nameStatus: "unverified" },
    { id: "m", name: "Metformin", strength: "500 mg", timing: ["morning", "night"], food: "after_food", days: 30, nameStatus: "unclear" },
  ],
  nextStep: "Come back in a month",
  nextStepLocal: null,
};

const blank = {
  medicine_name: null, name: null, name_quote: null, strength: null, strength_quote: null, timing: null, timing_quote: null,
  food: null, food_quote: null, days: null, days_quote: null, text: null, text_local: null, text_quote: null,
};

const reply = "Amlodipine रात को नहीं, सुबह लेनी है";
const replyEnglish = "Amlodipine is to be taken in the morning, not at night";
let n = 0;
const ids = () => `new${++n}`;

describe("applyRevision", () => {
  it("changes only the field that was corrected", () => {
    const raw: RawRevision = {
      intent: "change",
      changes: [{ ...blank, target: "medicine", action: "update", medicine_name: "Amlodipine", timing: ["morning"], timing_quote: "in the morning, not at night" }],
    };
    const out = applyRevision(plan, raw, [reply, replyEnglish], ids);
    expect(out.intent).toBe("change");
    expect(out.plan.medicines[0].timing).toEqual(["morning"]);
    expect(out.plan.medicines[0].strength).toBe("5 mg");
    expect(out.plan.medicines[1]).toEqual(plan.medicines[1]);
    expect(out.plan.problem).toBe(plan.problem);
  });

  it("ignores a change whose words were not in the reply", () => {
    const raw: RawRevision = {
      intent: "change",
      changes: [{ ...blank, target: "medicine", action: "update", medicine_name: "Amlodipine", strength: "10 mg", strength_quote: "10 mg" }],
    };
    const out = applyRevision(plan, raw, [reply, replyEnglish], ids);
    expect(out.intent).toBe("unclear");
    expect(out.plan).toBe(plan);
  });

  it("finds the medicine even if the name was misheard", () => {
    const raw: RawRevision = {
      intent: "change",
      changes: [{ ...blank, target: "medicine", action: "update", medicine_name: "Amlodipin", timing: ["morning"], timing_quote: "सुबह लेनी है" }],
    };
    expect(applyRevision(plan, raw, [reply, replyEnglish], ids).plan.medicines[0].timing).toEqual(["morning"]);
  });

  it("passes yes, no and unclear through without touching the plan", () => {
    for (const intent of ["confirm", "reject", "unclear"] as const) {
      const out = applyRevision(plan, { intent, changes: [] }, [reply], ids);
      expect(out.intent).toBe(intent);
      expect(out.plan).toBe(plan);
    }
  });

  it("removes a medicine only when it is named in the reply", () => {
    const said = "Metformin नहीं दी है";
    const raw: RawRevision = { intent: "change", changes: [{ ...blank, target: "medicine", action: "remove", medicine_name: "Metformin", name_quote: "Metformin" }] };
    expect(applyRevision(plan, raw, [said], ids).plan.medicines.map((m) => m.name)).toEqual(["Amlodipine"]);
    expect(applyRevision(plan, raw, ["something else entirely"], ids).intent).toBe("unclear");
  });
});

describe("name matching", () => {
  it("scores close names highly and picks the closest", () => {
    expect(nameSimilarity("Metfornin", "Metformin")).toBeGreaterThan(0.8);
    expect(nameSimilarity("Amlodipine", "Paracetamol")).toBeLessThan(0.5);
    expect(closestName("amlodipin", ["Metformin", "Amlodipine"])).toBe(1);
    expect(closestName("Aspirin", ["Metformin", "Amlodipine"])).toBe(-1);
  });
});
