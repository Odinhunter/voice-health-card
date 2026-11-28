import { describe, expect, it } from "vitest";
import type { Plan } from "@/lib/plan";
import { mergePhoto, parseDuration, parseFrequency, planFromPhoto, tidyName, type PhotoMedicine } from "@/lib/prescription";

let n = 0;
const ids = () => `p${++n}`;

const spoken: Plan = {
  forWhom: "self",
  speaker: "doctor",
  problem: "High blood pressure",
  problemLocal: null,
  medicines: [
    // Speech recognition misheard the name.
    { id: "a", name: "Amlodepin", strength: "5 mg", timing: ["night"], food: null, days: 30, nameStatus: "unverified" },
    // The doctor said the generic name; the paper has a brand name.
    { id: "m", name: "Metformin", strength: "500 mg", timing: ["morning", "night"], food: "after_food", days: 30, nameStatus: "unverified" },
  ],
  nextStep: null,
  nextStepLocal: null,
};

const med = (name: string, extra: Partial<PhotoMedicine> = {}): PhotoMedicine => ({
  name, strength: null, dose: null, frequency: null, duration: null, ...extra,
});

describe("mergePhoto", () => {
  it("uses the photo's spelling when the names are close", () => {
    const out = mergePhoto(spoken, [med("Amlodipine", { strength: "5mg" })], ids);
    expect(out.medicines[0].name).toBe("Amlodipine");
    expect(out.medicines[0].nameStatus).toBe("verified");
  });

  it("flags a spoken medicine that is not on the photo", () => {
    const out = mergePhoto(spoken, [med("Amlodipine"), med("Glycomet", { strength: "500" })], ids);
    const metformin = out.medicines.find((m) => m.name === "Metformin");
    expect(metformin?.nameStatus).toBe("unclear");
  });

  it("adds medicines that are only on the photo, marked as not double-checked", () => {
    const out = mergePhoto(spoken, [med("Amlodipine"), med("Glycomet", { strength: "500", frequency: "BD", duration: "1 month" })], ids);
    const added = out.medicines.find((m) => m.name === "Glycomet");
    expect(added).toMatchObject({ nameStatus: "unverified", timing: ["morning", "night"], days: 30 });
  });

  it("shows the photo's strength, tagged, when speech and photo disagree", () => {
    const out = mergePhoto(spoken, [med("Amlodipine", { strength: "10 mg" })], ids);
    expect(out.medicines[0].strength).toBe("10 mg");
    expect(out.medicines[0].nameStatus).toBe("unclear");
  });

  it("fills gaps from the photo without overriding what was said", () => {
    const quiet: Plan = { ...spoken, medicines: [{ ...spoken.medicines[0], strength: null, timing: [], days: null }] };
    const out = mergePhoto(quiet, [med("Amlodipine", { strength: "5 mg", frequency: "HS", duration: "30 days", dose: "1 tab" })], ids);
    expect(out.medicines[0]).toMatchObject({ strength: "5 mg", timing: ["night"], days: 30, dose: "1 tab", nameStatus: "verified" });
  });

  it("ignores names on the photo that are not in English letters", () => {
    const out = mergePhoto({ ...spoken, medicines: [] }, [med("कैलपोल")], ids);
    expect(out.medicines).toHaveLength(0);
  });
});

describe("reading the paper", () => {
  it("tidies names written in capitals and drops the form prefix", () => {
    expect(tidyName("CALPOL")).toBe("Calpol");
    expect(tidyName("MEFTAL-P")).toBe("Meftal-P");
    expect(tidyName("Syp CALPOL")).toBe("Calpol");
    expect(tidyName("Kanchanar guggul")).toBe("Kanchanar guggul");
    expect(tidyName("styplon tab")).toBe("Styplon");
    expect(tidyName("Signu Cap")).toBe("Signu");
  });

  it("understands common frequency shorthand", () => {
    expect(parseFrequency("TDS")).toEqual(["morning", "afternoon", "night"]);
    expect(parseFrequency("1-0-1")).toEqual(["morning", "night"]);
    expect(parseFrequency("2 tab x 3")).toEqual(["morning", "afternoon", "night"]);
    expect(parseFrequency("Q6H")).toEqual(["morning", "afternoon", "evening", "night"]);
    expect(parseFrequency("HS")).toEqual(["night"]);
    // Once a day with no time, or "when needed", is left as "time not said".
    expect(parseFrequency("OD")).toEqual([]);
    expect(parseFrequency("SOS")).toEqual([]);
  });

  it("understands common duration shorthand", () => {
    expect(parseDuration("5d")).toBe(5);
    expect(parseDuration("x 3 days")).toBe(3);
    expect(parseDuration("1 month")).toBe(30);
    expect(parseDuration("2 weeks")).toBe(14);
    expect(parseDuration("5/7")).toBe(5);
    expect(parseDuration("stat")).toBeNull();
  });

  it("builds a plan from the photo alone, as written by the doctor", () => {
    const plan = planFromPhoto([med("CALPOL", { strength: "250/5", dose: "4 ml", frequency: "Q6H", duration: "3 d" })], "URTI", ids);
    expect(plan.speaker).toBe("doctor");
    expect(plan.problem).toBe("URTI");
    expect(plan.medicines[0]).toMatchObject({ name: "Calpol", strength: "250/5", dose: "4 ml", days: 3 });
    const shouting = planFromPhoto([med("DELCON", { dose: "3 ML", frequency: "TDS" })], null, ids);
    expect(shouting.medicines[0].dose).toBe("3 ml");
  });
});
