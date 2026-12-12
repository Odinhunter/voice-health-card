import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isPdf, textLines } from "@/lib/client/pdf";
import { checkAgainstPdf, foundInPdf, numbersOf } from "@/lib/papers/check";
import type { PaperReading, PaperTest } from "@/lib/papers/schema";

const test = (name: string, value: string): PaperTest => ({ name, value, unit: null, range: null, flag: null, outside: null, unclear: false });
const item = (str: string, x: number, y: number) => ({ str, transform: [1, 0, 0, 1, x, y] });

describe("PDF papers", () => {
  it("recognises a PDF by type or by name (some Android pickers send no type)", () => {
    expect(isPdf(new File(["x"], "r.pdf", { type: "" }))).toBe(true);
    expect(isPdf(new Blob(["x"], { type: "application/pdf" }))).toBe(true);
    expect(isPdf(new File(["x"], "r.jpg", { type: "image/jpeg" }))).toBe(false);
  });

  it("puts a PDF's text pieces back into lines, top to bottom, left to right", () => {
    const lines = textLines([item("14.2", 200, 695.5), item("Haemoglobin", 50, 695), item("Lab", 50, 790), item(" ", 10, 10), item("g/dL", 270, 695)]);
    expect(lines).toEqual(["Lab", "Haemoglobin 14.2 g/dL"]);
  });

  it("reads numbers with Indian grouping, and not the digits inside test names", () => {
    expect(numbersOf("Platelet count 2,45,000 /cumm")).toEqual([245000]);
    expect(numbersOf("HbA1c 7.10 %")).toEqual([7.1]);
    expect(numbersOf("T3 total")).toEqual([]);
  });

  it("confirms a value printed next to its test's name, and only then", () => {
    const lines = ["Haemoglobin 14.2 g/dL 13.0 - 17.0", "Platelet count 2,45,000 /cumm 1,50,000 - 4,10,000", "HBsAg Negative"];
    expect(foundInPdf(test("Haemoglobin", "14.2"), lines)).toBe(true);
    expect(foundInPdf(test("Platelet Count", "245000"), lines)).toBe(true);
    expect(foundInPdf(test("HBsAg", "negative"), lines)).toBe(true);
    // The AI misread the value: no confirmation.
    expect(foundInPdf(test("Haemoglobin", "11.4"), lines)).toBe(false);
    // The number is on the page, but on another test's line.
    expect(foundInPdf(test("Haemoglobin", "13.0"), ["Glucose 13.0"])).toBe(false);
    // A name made only of common words cannot be matched.
    expect(foundInPdf(test("Total", "14.2"), lines)).toBe(false);
  });

  it("marks found tests and leaves a scanned page (no text) alone", () => {
    const reading = { tests: [test("Haemoglobin", "14.2"), test("Glucose", "92")] } as PaperReading;
    const checked = checkAgainstPdf(reading, ["Haemoglobin 14.2 g/dL"]);
    expect(checked.tests.map((t) => t.inPdf ?? false)).toEqual([true, false]);
    expect(checkAgainstPdf(reading, [])).toBe(reading);
    expect(checkAgainstPdf(reading, undefined)).toBe(reading);
  });

  it("serves the same pdf.js version the app bundles (a mismatch stops the reader)", () => {
    const installed = JSON.parse(readFileSync("node_modules/pdfjs-dist/package.json", "utf8")).version;
    expect(readFileSync("public/vendor/pdfjs/VERSION", "utf8").trim()).toBe(installed);
  });
});
