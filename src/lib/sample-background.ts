import type { Background, Source } from "./background/schema";
import { SAMPLE_CHILD_ID, SAMPLE_ELDER_ID, SAMPLE_OWNER_ID } from "./sample-family";

/**
 * Ramesh's made-up health history, as Lakshmi (his daughter-in-law) might
 * have told it in the interview, so the Doctor card shows what a filled-in
 * history looks like.
 */
export function sampleBackground(now: number): Background {
  const year = new Date(now).getFullYear();
  const at = now - 3 * 24 * 60 * 60 * 1000;
  const source: Source = { by: "family", answerer: "Lakshmi Sharma", via: "sample", at };
  const base = { labelLocal: null, unsure: false, source };
  return {
    personId: SAMPLE_ELDER_ID,
    topics: {
      conditions: { status: "answered", at, source },
      medicines: { status: "answered", at, source },
      allergies: { status: "answered", at, source },
      procedures: { status: "answered", at, source },
      family: { status: "answered", at, source },
      habits: { status: "answered", at, source },
    },
    items: [
      { ...base, id: "sample-bg-diabetes", topic: "conditions", labelEn: "Diabetes", code: "diabetes", words: "Papa ko sugar hai, 2012 se", since: { year: 2012, approx: false, childhood: false, words: "2012 se" }, treatment: ["tablets"] },
      { ...base, id: "sample-bg-bp", topic: "conditions", labelEn: "High blood pressure", code: "hypertension", words: "BP bhi hai, lagbhag 15 saal se", since: { year: year - 15, approx: true, childhood: false, words: "lagbhag 15 saal se" }, treatment: ["tablets"] },
      { ...base, id: "sample-bg-glycomet", topic: "medicines", labelEn: "Glycomet 500", code: null, words: "Glycomet 500 subah shaam", forWhat: "Diabetes", salt: "Metformin" },
      { ...base, id: "sample-bg-telma", topic: "medicines", labelEn: "Telma 40", code: null, words: "Telma 40 roz subah", forWhat: "High blood pressure", salt: "Telmisartan" },
      { ...base, id: "sample-bg-sulfa", topic: "allergies", labelEn: "Sulfa drugs", code: "sulfa", words: "sulfa wali dawai se poore badan pe daane ho gaye the", category: "medicine", reaction: ["rash"] },
      { ...base, id: "sample-bg-cataract", topic: "procedures", labelEn: "Cataract operation", code: "cataract", words: "2019 mein motiyabind ka operation", kind: "operation", when: { year: 2019, approx: false, childhood: false, words: "2019 mein" } },
      { ...base, id: "sample-bg-family-heart", topic: "family", labelEn: "Heart disease", code: "heart", words: "unke pitaji ko heart ki problem thi", relations: ["father"] },
    ],
    quick: { bloodGroup: "B+" },
    draft: null,
    updatedAt: at,
  };
}

/** Lakshmi's own history, as she told it: matches her sample visits (diabetes and BP on Metformin and Amlodipine). */
export function sampleOwnerBackground(now: number): Background {
  const year = new Date(now).getFullYear();
  const at = now - 6 * 24 * 60 * 60 * 1000;
  const source: Source = { by: "self", answerer: null, via: "sample", at };
  const base = { labelLocal: null, unsure: false, source };
  return {
    personId: SAMPLE_OWNER_ID,
    topics: {
      conditions: { status: "answered", at, source },
      medicines: { status: "answered", at, source },
      allergies: { status: "none", at, source },
      procedures: { status: "answered", at, source },
      family: { status: "answered", at, source },
      habits: { status: "answered", at, source },
    },
    items: [
      { ...base, id: "sample-bg-l-diabetes", topic: "conditions", labelEn: "Diabetes", code: "diabetes", words: "Sugar hai, lagbhag 8 saal se", since: { year: year - 8, approx: true, childhood: false, words: "lagbhag 8 saal se" }, treatment: ["tablets"] },
      { ...base, id: "sample-bg-l-bp", topic: "conditions", labelEn: "High blood pressure", code: "hypertension", words: "BP bhi hai, 2020 se", since: { year: 2020, approx: false, childhood: false, words: "2020 se" }, treatment: ["tablets"] },
      { ...base, id: "sample-bg-l-metformin", topic: "medicines", labelEn: "Metformin 500", code: null, words: "Metformin 500 subah shaam", forWhat: "Diabetes", salt: "Metformin" },
      { ...base, id: "sample-bg-l-amlodipine", topic: "medicines", labelEn: "Amlodipine 5 mg", code: null, words: "Amlodipine 5 raat ko", forWhat: "High blood pressure", salt: "Amlodipine" },
      { ...base, id: "sample-bg-l-csection", topic: "procedures", labelEn: "Caesarean delivery", code: "csection", words: "Rohan operation se hua tha, 1992 mein", kind: "operation", when: { year: 1992, approx: false, childhood: false, words: "1992 mein" } },
      { ...base, id: "sample-bg-l-family-diabetes", topic: "family", labelEn: "Diabetes", code: "diabetes", words: "Maa ko bhi sugar thi", relations: ["mother"] },
    ],
    quick: { tobacco: "no", alcohol: "no", bloodGroup: "O+" },
    draft: null,
    updatedAt: at,
  };
}

/** Aarav's history, told by his grandmother Lakshmi: asthma with an inhaler, and a peanut rash. */
export function sampleChildBackground(now: number): Background {
  const at = now - 4 * 24 * 60 * 60 * 1000;
  const source: Source = { by: "family", answerer: "Lakshmi Sharma", via: "sample", at };
  const base = { labelLocal: null, unsure: false, source };
  return {
    personId: SAMPLE_CHILD_ID,
    topics: {
      conditions: { status: "answered", at, source },
      medicines: { status: "answered", at, source },
      allergies: { status: "answered", at, source },
      procedures: { status: "none", at, source },
      family: { status: "answered", at, source },
      habits: { status: "answered", at, source },
    },
    items: [
      { ...base, id: "sample-bg-a-asthma", topic: "conditions", labelEn: "Asthma", code: "asthma", words: "Aarav ko bachpan se saans ki problem hai", since: { year: null, approx: false, childhood: true, words: "bachpan se" }, treatment: ["inhaler"] },
      { ...base, id: "sample-bg-a-asthalin", topic: "medicines", labelEn: "Asthalin inhaler", code: null, words: "Asthalin pump, jab saans phoole", forWhat: "Asthma", salt: "Salbutamol" },
      { ...base, id: "sample-bg-a-peanut", topic: "allergies", labelEn: "Peanuts", code: "peanut", words: "moongphali khaane se daane nikal aate hain", category: "food", reaction: ["rash"] },
      { ...base, id: "sample-bg-a-family-diabetes", topic: "family", labelEn: "Diabetes", code: "diabetes", words: "dadi aur pardada ko sugar hai", relations: ["grandparent"] },
    ],
    quick: { bloodGroup: "B+" },
    draft: null,
    updatedAt: at,
  };
}

/** Every sample history: Lakshmi, Ramesh and Aarav. Rohan is left blank on purpose. */
export function sampleBackgrounds(now: number): Background[] {
  return [sampleOwnerBackground(now), sampleBackground(now), sampleChildBackground(now)];
}
