import { describe, expect, it } from "vitest";
import { buildDoctorCard, CARD_VISIT_LIMIT } from "@/lib/doctor-card";
import { DAY_MS, type Medicine, type Plan } from "@/lib/plan";
import { PatientSchema, type Visit } from "@/lib/types";

const today = new Date(2026, 10, 28, 10, 0, 0).getTime();

const med = (name: string, overrides: Partial<Medicine> = {}): Medicine => ({
  id: name.toLowerCase(),
  name,
  strength: "5 mg",
  timing: ["night"],
  food: null,
  days: 30,
  nameStatus: "unverified",
  ...overrides,
});

const visit = (id: string, daysAgo: number, plan: Partial<Plan>): Visit => ({
  id,
  createdAt: today - daysAgo * DAY_MS,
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
    medicines: [],
    nextStep: null,
    nextStepLocal: null,
    ...plan,
  },
});

describe("buildDoctorCard", () => {
  it("lists only medicines still being taken, with the day of the course", () => {
    const card = buildDoctorCard(
      [
        visit("new", 3, { medicines: [med("Amlodipine")] }),
        visit("old", 62, { speaker: "patient", medicines: [med("Paracetamol", { days: 3 })] }),
      ],
      today,
    );
    expect(card.takingNow.map((m) => m.name)).toEqual(["Amlodipine"]);
    expect(card.takingNow[0].day).toBe(4);
    expect(card.takingNow[0].speaker).toBe("doctor");
  });

  it("keeps every visit, newest first, and marks medicines still taken", () => {
    const card = buildDoctorCard(
      [
        visit("old", 62, { medicines: [med("Paracetamol", { days: 3 })] }),
        visit("new", 3, { medicines: [med("Amlodipine")] }),
      ],
      today,
    );
    expect(card.visits.map((v) => v.id)).toEqual(["new", "old"]);
    expect(card.visits[0].medicines).toEqual([{ label: "Amlodipine 5 mg", stillTaking: true }]);
    expect(card.visits[1].medicines[0].stillTaking).toBe(false);
  });

  it("puts only non-doctor problems under 'patient says'", () => {
    const card = buildDoctorCard(
      [
        visit("doc", 3, { problem: "High blood pressure" }),
        visit("pat", 10, { speaker: "patient", problem: "Fever and cough" }),
        visit("fam", 12, { speaker: "family", forWhom: "mother", problem: "Knee pain" }),
      ],
      today,
    );
    expect(card.patientSays.map((n) => n.text)).toEqual(["Fever and cough", "Knee pain"]);
    expect(card.patientSays[1].forWhom).toBe("mother");
  });

  it("does not show a duration it was never told", () => {
    const card = buildDoctorCard([visit("v", 400, { medicines: [med("Thyronorm", { days: null })] })], today);
    expect(card.takingNow[0].day).toBeNull();
    expect(card.takingNow[0].days).toBeNull();
  });

  it("returns all visits so none are silently dropped", () => {
    const many = Array.from({ length: CARD_VISIT_LIMIT + 3 }, (_, i) => visit(`v${i}`, i + 1, {}));
    expect(buildDoctorCard(many, today).visits).toHaveLength(CARD_VISIT_LIMIT + 3);
  });
});

describe("PatientSchema", () => {
  it("accepts typed details and rejects bad ones", () => {
    expect(PatientSchema.safeParse({ name: " Sunita ", age: 58, sex: "F" }).data?.name).toBe("Sunita");
    expect(PatientSchema.safeParse({ name: "", age: null, sex: null }).success).toBe(false);
    expect(PatientSchema.safeParse({ name: "A", age: 200, sex: null }).success).toBe(false);
    expect(PatientSchema.safeParse({ name: "A", age: 4.5, sex: null }).success).toBe(false);
    expect(PatientSchema.safeParse({ name: "A".repeat(61), age: null, sex: null }).success).toBe(false);
  });
});
