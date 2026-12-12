import { describe, expect, it } from "vitest";
import { DAY_MS } from "@/lib/plan";
import { dosesForDay, isMissed, nextDose, slotMinutes } from "@/lib/schedule";
import { DEFAULT_SETTINGS, type Visit } from "@/lib/types";

const meals = DEFAULT_SETTINGS.meals; // breakfast 8:00, lunch 13:30, dinner 20:30

function at(day: number, h: number, m = 0): number {
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

const today = new Date(2026, 10, 28, 0, 0, 0).getTime();

const visit = (createdAt: number, overrides: Partial<Visit["plan"]> = {}): Visit => ({
  personId: "p1",
  id: `v${createdAt}`,
  createdAt,
  transcript: "",
  english: "",
  language: "hi-IN",
  audio: null,
  audioType: null,
  sample: false,
  plan: {
    forWhom: "self",
    speaker: "doctor",
    problem: null,
    problemLocal: null,
    nextStep: null,
    nextStepLocal: null,
    medicines: [
      { id: "a", name: "Amlodipine", strength: "5 mg", timing: ["night"], food: null, days: 30, nameStatus: "verified" },
      { id: "m", name: "Metformin", strength: "500 mg", timing: ["morning", "night"], food: "after_food", days: 30, nameStatus: "verified" },
    ],
    ...overrides,
  },
});

describe("slotMinutes", () => {
  it("places doses around meals", () => {
    expect(slotMinutes("morning", "after_food", meals)).toBe(8 * 60 + 30);
    expect(slotMinutes("night", "before_food", meals)).toBe(20 * 60);
    expect(slotMinutes("night", null, meals)).toBe(20 * 60 + 30);
  });
});

describe("dosesForDay", () => {
  it("lists each dose in time order", () => {
    const doses = dosesForDay([visit(at(today, 10))], today, meals);
    expect(doses.map((d) => `${d.medicine.name}@${new Date(d.at).getHours()}:${new Date(d.at).getMinutes()}`)).toEqual([
      "Metformin@8:30",
      "Amlodipine@20:30",
      "Metformin@21:0",
    ]);
  });

  it("stops after the course ends", () => {
    const v = visit(at(today - 30 * DAY_MS, 10));
    expect(dosesForDay([v], today - DAY_MS, meals)).toHaveLength(3);
    expect(dosesForDay([v], today, meals)).toHaveLength(0);
  });

  it("uses the newest visit when a medicine repeats", () => {
    const old = visit(at(today - 5 * DAY_MS, 10));
    const newer = visit(at(today, 9), {
      medicines: [{ id: "a2", name: "Amlodipine", strength: "10 mg", timing: ["morning"], food: null, days: 30, nameStatus: "verified" }],
    });
    const doses = dosesForDay([old, newer], today, meals);
    expect(doses.filter((d) => d.medicine.name === "Amlodipine").map((d) => d.medicine.strength)).toEqual(["10 mg"]);
  });

  it("skips medicines with no time of day said", () => {
    const v = visit(at(today, 9), {
      medicines: [{ id: "x", name: "Vitamin D", strength: null, timing: [], food: null, days: null, nameStatus: "unverified" }],
    });
    expect(dosesForDay([v], today, meals)).toHaveLength(0);
  });
});

describe("nextDose", () => {
  it("shows the next untaken dose today, then tomorrow's first", () => {
    const visits = [visit(at(today, 7))];
    const morning = nextDose(visits, [], at(today, 7), meals);
    expect(morning?.dose.medicine.name).toBe("Metformin");
    expect(morning?.tomorrow).toBe(false);

    const all = dosesForDay(visits, today, meals).map((d) => ({ key: d.key, takenAt: 0 }));
    const late = nextDose(visits, all, at(today, 22), meals);
    expect(late?.tomorrow).toBe(true);
    expect(new Date(late!.dose.at).getHours()).toBe(8);
  });
});

describe("missed doses", () => {
  const v = visit(at(today, 9));
  const morning = dosesForDay([v], today, meals).find((d) => d.timing === "morning")!; // Metformin, 8:30 after breakfast

  it("is not missed until three hours after its time", () => {
    expect(isMissed(morning, morning.at + 2 * 60 * 60 * 1000, new Set())).toBe(false);
    expect(isMissed(morning, morning.at + 3 * 60 * 60 * 1000 + 1, new Set())).toBe(true);
  });

  it("is never missed once taken", () => {
    expect(isMissed(morning, at(today, 22), new Set([morning.key]))).toBe(false);
  });
});
