import type { Background, Source } from "./background/schema";
import { SAMPLE_ELDER_ID } from "./sample-family";

/**
 * Ramesh's made-up health history, as Lakshmi (his daughter-in-law) might
 * have told it in the interview, so the Doctor card shows what a filled-in
 * history looks like. Lakshmi's own history is left empty for a live try.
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
