import { describe, expect, it } from "vitest";
import { buildRecordsPdf, readRecords, toRecords } from "@/lib/records";
import { sampleFamily } from "@/lib/sample-family";
import { DEFAULT_SETTINGS } from "@/lib/types";

const now = Date.UTC(2026, 10, 30);
const { people, visits } = sampleFamily("hi-IN", now);
const settings = { ...DEFAULT_SETTINGS, ownerId: people[0].id, language: "hi-IN" as const };
const text = (pdf: Uint8Array) => new TextDecoder().decode(pdf);

describe("records file", () => {
  it("round-trips people, visits and doses through the PDF", () => {
    const doses = [{ key: `${visits[0].id}:x:0:night`, takenAt: now }, { key: "missing-visit:x:0:night", takenAt: now }];
    const pdf = buildRecordsPdf(toRecords(settings, people, visits, doses, now));
    const back = readRecords(text(pdf));
    expect(back?.people).toEqual(people);
    expect(back?.visits.map((v) => v.id)).toEqual(visits.map((v) => v.id));
    expect(back?.visits[0].plan).toEqual(visits[0].plan);
    // Doses for visits not in the file are dropped.
    expect(back?.doses).toEqual([doses[0]]);
    expect(back?.ownerId).toBe(people[0].id);
  });

  it("is a PDF with a readable summary and correct offsets", () => {
    const s = text(buildRecordsPdf(toRecords(settings, people, visits, [], now)));
    expect(s.startsWith("%PDF-1.4")).toBe(true);
    expect(s).toContain("Lakshmi Sharma");
    expect(s).toContain("Amlodipine");
    const xref = Number(s.match(/startxref\n(\d+)/)?.[1]);
    expect(s.slice(xref, xref + 4)).toBe("xref");
    for (const m of s.matchAll(/^(\d{10}) 00000 n $/gm)) expect(s.slice(Number(m[1])).match(/^\d+ 0 obj/)).not.toBeNull();
  });

  it("escapes brackets so the PDF stays valid", () => {
    const odd = { ...visits[0], plan: { ...visits[0].plan, problem: "Fever (high) \\ cough" } };
    const s = text(buildRecordsPdf(toRecords(settings, people, [odd], [], now)));
    expect(s).toContain("Fever \\(high\\) \\\\ cough");
  });

  it("refuses files that are not Parchi records, or were tampered with", () => {
    expect(readRecords("%PDF-1.4 nothing here")).toBeNull();
    const evil = Buffer.from(JSON.stringify({ format: "parchi-records", version: 1, exportedAt: 1, ownerId: null, language: null, people: [{ id: "x", name: "<b>", relation: "self", language: "hi-IN", birthYear: null, sex: null, createdAt: 1, sample: false }], visits: [{ id: "v", personId: "x", createdAt: 1, plan: visits[0].plan, transcript: "", english: "", language: "hi-IN", sample: false, audioUrl: "https://evil.example/a.mp3" }], doses: [] })).toString("base64");
    expect(readRecords(`%PARCHI-DATA-BEGIN\n${evil}\n%PARCHI-DATA-END`)).toBeNull();
  });
});
