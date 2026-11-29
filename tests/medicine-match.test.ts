import { describe, expect, it } from "vitest";
import data from "@/lib/server/medicines.json";
import {
  buildCatalogue,
  categoriesFor,
  matchMedicine,
  parseName,
  soundKey,
  spokenNumbers,
  type CatalogueEntry,
} from "@/lib/medicine-match";
import { flagSimilar, pickCandidate, resolveMedicine, type Matcher } from "@/lib/medicine-resolve";
import type { Medicine, Plan } from "@/lib/plan";
import { applyRevision, type RawRevision } from "@/lib/server/revise";

const catalogue = buildCatalogue(data.medicines as CatalogueEntry[]);
const match: Matcher = (name, cats) => matchMedicine(catalogue, name, cats);
const nameOf = (heard: string) => {
  const r = match(heard, []);
  return r.status === "match" ? r.entry.name : r.status;
};

describe("matching heard names to the medicine list", () => {
  it("hears brands the way speech recognition writes them", () => {
    expect(nameOf("Montac FX")).toBe("Montek FX");
    expect(nameOf("MONTEKFX")).toBe("Montek FX");
    expect(nameOf("dolo six fifty")).toBe("Dolo 650");
    expect(nameOf("pan d")).toBe("Pan-D");
    expect(nameOf("Glycomet GP 1")).toBe("Glycomet-GP 1");
    expect(nameOf("Metfornin")).toBe("Metformin");
    expect(nameOf("Thyronorm 50 mcg")).toBe("Thyronorm 50mcg");
  });

  it("asks instead of guessing when the product is not clear", () => {
    const r = match("Montek", categoriesFor("severe cold"));
    expect(r.status).toBe("ambiguous");
    expect(r.candidates.map((c) => c.name)).toContain("Montek LC");
    expect(r.candidates.length).toBeLessThanOrEqual(3);
  });

  it("never fuzzy-matches the variant, where two medicines differ", () => {
    expect(nameOf("Montek LC")).toBe("Montek LC");
    expect(nameOf("Montek FX")).toBe("Montek FX");
  });

  it("leaves unknown names alone", () => {
    expect(match("Xyzzol", []).status).toBe("none");
  });

  it("normalises spoken numbers and sounds", () => {
    expect(spokenNumbers("dolo six fifty")).toBe("dolo 650");
    expect(spokenNumbers("five hundred mg")).toBe("500 mg");
    expect(spokenNumbers("twenty five")).toBe("25");
    expect(soundKey("Montac")).toBe(soundKey("Montek"));
    expect(parseName("Montek LC Kid Tablet")).toEqual({ stem: "montek", variant: "lckid" });
  });
});

const med = (id: string, name: string, extra: Partial<Medicine> = {}): Medicine => ({
  id, name, strength: null, timing: ["morning", "night"], food: "after_food", days: null, nameStatus: "unverified", ...extra,
});

describe("applying matches to a plan", () => {
  it("keeps what was heard next to the list name, and adds no dose", () => {
    const out = resolveMedicine(med("a", "Montac FX"), match, []);
    expect(out.name).toBe("Montek FX");
    expect(out.heardAs).toBe("Montac FX");
    expect(out.salt).toContain("Montelukast");
    expect(out.strength).toBeNull();
    expect(out.days).toBeNull();
    expect(out.nameStatus).toBe("unverified");
  });

  it("marks an unknown name for checking", () => {
    expect(resolveMedicine(med("a", "Xyzzol"), match, []).nameStatus).toBe("unclear");
  });

  it("lets the family pick one of the suggestions", () => {
    const amb = resolveMedicine(med("a", "Montek"), match, []);
    const picked = pickCandidate(amb, { name: "Montek LC", salt: "Levocetirizine + Montelukast" });
    expect(picked.name).toBe("Montek LC");
    expect(picked.candidates).toBeUndefined();
  });

  it("flags two medicines that share a salt", () => {
    const [a, b] = flagSimilar([
      resolveMedicine(med("a", "Montek LC"), match, []),
      resolveMedicine(med("b", "Montek FX"), match, []),
    ]);
    expect(a.similarTo).toBe("Montek FX");
    expect(b.similarTo).toBe("Montek LC");
  });
});

describe("saying a name again corrects it instead of adding it", () => {
  const plan: Plan = {
    forWhom: "self",
    speaker: "doctor",
    problem: "severe cold",
    problemLocal: null,
    medicines: [resolveMedicine(med("a", "Montac FX"), match, [])],
    nextStep: null,
    nextStepLocal: null,
  };
  const blank = {
    medicine_name: null, name: null, name_quote: null, strength: null, strength_quote: null, timing: null, timing_quote: null,
    food: null, food_quote: null, days: null, days_quote: null, text: null, text_local: null, text_quote: null,
  };
  const reply = "it is MONTEKFX";

  it("turns an 'add' of the same brand into an update of that row", () => {
    const raw: RawRevision = {
      intent: "change",
      changes: [{ ...blank, target: "medicine", action: "add", name: "MONTEKFX", name_quote: "MONTEKFX" }],
    };
    const out = applyRevision(plan, raw, [reply], () => "new", match);
    expect(out.plan.medicines).toHaveLength(1);
    expect(out.plan.medicines[0].name).toBe("Montek FX");
    expect(out.plan.medicines[0].timing).toEqual(["morning", "night"]);
  });

  it("does not guess between two rows of the same brand", () => {
    const two: Plan = { ...plan, medicines: [med("a", "Montek LC"), med("b", "Montek BL")] };
    const raw: RawRevision = {
      intent: "change",
      changes: [{ ...blank, target: "medicine", action: "add", name: "MONTEKFX", name_quote: "MONTEKFX" }],
    };
    const out = applyRevision(two, raw, [reply], () => "new", match);
    expect(out.intent).toBe("unclear");
    expect(out.plan.medicines).toHaveLength(2);
  });
});
