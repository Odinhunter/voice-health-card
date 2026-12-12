import { describe, expect, it } from "vitest";
import { emptyBackground } from "@/lib/background/schema";
import {
  addSuggestion,
  isEmptyReading,
  looksLikeResult,
  mergeReadings,
  nameCheck,
  outsideRange,
  paperDate,
  parsePaperAnswer,
  parsePrintedDate,
  printedFlag,
  sortPapers,
  suggestionsFrom,
} from "@/lib/papers/check";
import { newPaper, PaperSchema, type Paper, type PaperReading } from "@/lib/papers/schema";
import { samplePapers } from "@/lib/sample-papers";
import { sampleBackground } from "@/lib/sample-background";

const now = new Date(2026, 11, 12, 10).getTime();

const reading = (over: Partial<PaperReading> = {}): PaperReading => ({
  kind: "lab",
  dateText: null,
  date: null,
  facility: null,
  doctor: null,
  patientName: null,
  tests: [],
  diagnoses: [],
  medicines: [],
  procedures: [],
  ...over,
});

describe("printed dates", () => {
  it("reads day first, as Indian papers print them", () => {
    expect(parsePrintedDate("03/04/2024", now)).toBe("2024-04-03");
    expect(parsePrintedDate("18-10-2026", now)).toBe("2026-10-18");
    expect(parsePrintedDate("5.1.22", now)).toBe("2022-01-05");
    expect(parsePrintedDate("Date: 12-Mar-2025", now)).toBe("2025-03-12");
    expect(parsePrintedDate("21st September 2019", now)).toBe("2019-09-21");
    expect(parsePrintedDate("Mar 7, 2023", now)).toBe("2023-03-07");
    expect(parsePrintedDate("2024-02-29", now)).toBe("2024-02-29");
  });
  it("refuses dates it cannot be sure of", () => {
    expect(parsePrintedDate("31/02/2024", now)).toBeNull();
    expect(parsePrintedDate("14/01/2027", now)).toBeNull(); // future
    expect(parsePrintedDate("01/01/1930", now)).toBeNull();
    expect(parsePrintedDate("last Tuesday", now)).toBeNull();
    expect(parsePrintedDate(null, now)).toBeNull();
  });
});

describe("whose paper", () => {
  it("matches a shared name of three letters or more, ignoring titles", () => {
    expect(nameCheck("Mr. Ramesh Sharma", "Ramesh Sharma")).toBe("match");
    expect(nameCheck("MR R SHARMA", "Ramesh Sharma")).toBe("match");
    expect(nameCheck("SHARMA RAMESH", "Ramesh Sharma")).toBe("match");
    expect(nameCheck("Smt. Lakshmi Devi", "Lakshmi Sharma")).toBe("match");
  });
  it("flags another name, and says nothing when there is none", () => {
    expect(nameCheck("Mr. Suresh Gupta", "Ramesh Sharma")).toBe("mismatch");
    expect(nameCheck("Mr.", "Ramesh Sharma")).toBe("none");
    expect(nameCheck(null, "Ramesh Sharma")).toBe("none");
  });
  it("tells family members with the same surname apart", () => {
    expect(nameCheck("Mr. Ramesh Sharma", "Lakshmi Sharma")).toBe("mismatch");
    expect(nameCheck("R. Sharma", "Lakshmi Sharma")).toBe("mismatch");
    expect(nameCheck("Mrs. Sharma", "Lakshmi Sharma")).toBe("none");
    expect(nameCheck("Baby Aarav", "Aarav")).toBe("match");
    expect(nameCheck("Master Rohan", "Aarav")).toBe("mismatch");
  });
});

describe("high and low come only from the printed range", () => {
  it("reads ranges as printed", () => {
    expect(outsideRange("142", "70 - 100")).toBe("high");
    expect(outsideRange("62", "70-100")).toBe("low");
    expect(outsideRange("88", "70 – 100")).toBeNull();
    expect(outsideRange("210", "< 200")).toBe("high");
    expect(outsideRange("35", "> 40")).toBe("low");
    expect(outsideRange("6.2", "upto 5.7")).toBe("high");
    expect(outsideRange("1,50,000", "1,50,000 - 4,10,000")).toBeNull();
  });
  it("judges nothing it cannot read as numbers", () => {
    expect(outsideRange("Positive", "Negative")).toBeNull();
    expect(outsideRange("142", null)).toBeNull();
    expect(outsideRange("<5", "0-10")).toBeNull();
    expect(outsideRange("50", "100 - 70")).toBeNull();
  });
  it("keeps the paper's own H and L, and nothing else", () => {
    expect(printedFlag("H")).toBe("high");
    expect(printedFlag("↓")).toBe("low");
    expect(printedFlag("see note")).toBeNull();
    expect(printedFlag(null)).toBeNull();
  });
  it("knows what looks like a result", () => {
    expect(looksLikeResult("7.8")).toBe(true);
    expect(looksLikeResult("Non-reactive")).toBe(true);
    expect(looksLikeResult("Dr. Mehta")).toBe(false);
  });
});

describe("the model's answer", () => {
  it("is checked before it is trusted", () => {
    const answer = `Here you go:
{"kind":"Lab Report","date":"18/10/2026","patientName":"Mr. Ramesh Sharma","facility":"Sample Lab",
 "tests":[{"name":"HbA1c","value":"7.8","unit":"%","range":"4.0 - 5.6","flag":"H"},
          {"name":"Glucose","value":"88","unit":"mg/dL","range":"70-100","flag":null},
          {"name":"Comment","value":"Dr. Mehta","unit":"mg/dL"},
          {"name":"","value":"5"}],
 "diagnoses":["Type 2 diabetes","Type 2 diabetes"],"medicines":[{"name":"Glycomet","strength":"500 mg"},{"name":null}],"procedures":"none"}`;
    const r = parsePaperAnswer(answer, now);
    expect(r).not.toBeNull();
    expect(r!.kind).toBe("lab");
    expect(r!.date).toBe("2026-10-18");
    expect(r!.tests).toHaveLength(3);
    expect(r!.tests[0]).toMatchObject({ flag: "high", outside: "high", unclear: false });
    expect(r!.tests[1]).toMatchObject({ flag: null, outside: null });
    expect(r!.tests[2].unclear).toBe(true);
    expect(r!.diagnoses).toEqual(["Type 2 diabetes"]);
    expect(r!.medicines).toEqual([{ name: "Glycomet", strength: "500 mg" }]);
    expect(r!.procedures).toEqual([]);
  });
  it("says a medicine name was not clear instead of passing off 'Tab.' as one", () => {
    const r = parsePaperAnswer(`{"kind":"prescription","medicines":[{"name":"Tab. 500"},{"name":"Tab. Amlodipine","strength":"5 mg"},{"name":"Syp"}]}`, now)!;
    expect(r.medicines).toEqual([
      { name: "name not clear", strength: "500" },
      { name: "Tab. Amlodipine", strength: "5 mg" },
      { name: "name not clear", strength: null },
    ]);
  });
  it("refuses replies that are not JSON", () => {
    expect(parsePaperAnswer("Sorry, I can't read this.", now)).toBeNull();
    expect(parsePaperAnswer("{not json}", now)).toBeNull();
  });
  it("calls a blank page empty", () => {
    const r = parsePaperAnswer(`{"kind":"other","tests":[],"diagnoses":[],"medicines":[],"procedures":[]}`, now)!;
    expect(isEmptyReading(r)).toBe(true);
  });
});

describe("pages and papers", () => {
  it("merges pages: first page's details, every test once", () => {
    const merged = mergeReadings([
      reading({ kind: "lab", date: "2026-10-18", patientName: "R Sharma", tests: [{ name: "HbA1c", value: "7.8", unit: "%", range: null, flag: null, outside: null, unclear: false }] }),
      null,
      reading({ kind: "other", facility: "Lab", tests: [{ name: "hba1c", value: "7.8", unit: "%", range: null, flag: null, outside: null, unclear: false }, { name: "TSH", value: "2.1", unit: null, range: null, flag: null, outside: null, unclear: false }] }),
    ])!;
    expect(merged.kind).toBe("lab");
    expect(merged.facility).toBe("Lab");
    expect(merged.tests.map((t) => t.name)).toEqual(["HbA1c", "TSH"]);
    expect(mergeReadings([null])).toBeNull();
  });
  it("sorts newest paper first, by the paper's own date", () => {
    const a: Paper = { ...newPaper("a", "p", now - 1000), pageReadings: [reading({ date: "2020-01-01" })] };
    const b: Paper = { ...newPaper("b", "p", now - 5000), pageReadings: [reading({ date: "2025-06-01" })] };
    const c: Paper = { ...newPaper("c", "p", now), date: "2023-01-01" };
    expect(sortPapers([a, b, c]).map((p) => p.id)).toEqual(["b", "c", "a"]);
    expect(paperDate(c)).toBe("2023-01-01");
  });
  it("the sample report is a valid, checked paper", () => {
    for (const p of samplePapers(now)) expect(PaperSchema.safeParse(p).success).toBe(true);
  });
});

describe("suggestions for the health history", () => {
  it("offers only what the history does not have, never adding by itself", () => {
    const paper: Paper = {
      ...newPaper("x", "elder", now),
      status: "confirmed",
      pageReadings: [reading({ diagnoses: ["Type 2 Diabetes Mellitus", "Hypothyroidism", "Kidney function within normal limits", "No evidence of TB"], medicines: [{ name: "Glycomet 500", strength: null }, { name: "Thyronorm", strength: "50 mcg" }] })],
    };
    const bg = sampleBackground(now); // already has diabetes and Glycomet 500
    const items = suggestionsFrom(paper, bg, now, "family");
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ topic: "conditions", code: "thyroid", words: "Hypothyroidism" });
    expect(items[1]).toMatchObject({ topic: "medicines", labelEn: "Thyronorm 50 mcg" });
    expect(items.some((i) => i.code === "diabetes")).toBe(false);
    expect(items.every((i) => i.source.via === "paper")).toBe(true);
    const added = addSuggestion(emptyBackground("elder", now), items[0], now);
    expect(added.items).toHaveLength(1);
    expect(added.topics[items[0].topic]?.status).toBe("answered");
    expect(addSuggestion(added, items[0], now)).toBe(added);
  });
});
