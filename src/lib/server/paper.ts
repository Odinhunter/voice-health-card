import "server-only";
import { parsePaperAnswer } from "@/lib/papers/check";
import type { PaperReading } from "@/lib/papers/schema";
import { askAboutImage, SarvamError } from "./sarvam";

const PROMPT = `This is a photo of one page of an Indian medical paper: a prescription, a lab test report, a hospital discharge summary, or something else.
Copy what is printed or written. Never add anything that is not on the page, never explain, never give advice.
Return JSON only, no other text, in this shape:
{"kind":"prescription" | "lab" | "discharge" | "other",
 "date":"the report or visit date exactly as printed, or null",
 "facility":"hospital, clinic or lab name, or null",
 "doctor":"doctor's name, or null",
 "patientName":"patient's name exactly as printed, or null",
 "tests":[{"name":"test name as printed","value":"result exactly as printed","unit":"unit or null","range":"reference range exactly as printed, or null","flag":"H or L only if printed next to the result, else null"}],
 "diagnoses":["each illness diagnosed, as written, in English; leave out normal findings"],
 "medicines":[{"name":"medicine name letter for letter, in English letters","strength":"e.g. 500 mg, or null"}],
 "procedures":["operation or procedure done, as written"]}
Use empty lists when there is nothing. If the page is not a medical paper or cannot be read, return {"kind":"other","tests":[],"diagnoses":[],"medicines":[],"procedures":[]}.`;

/** Reads one page. Under the 60 s function limit, so a slow model gives our own "timeout", not a killed function. */
export async function readPaperPage(key: string, jpeg: Uint8Array, now: number): Promise<PaperReading> {
  const answer = await askAboutImage(key, jpeg, PROMPT, 50_000);
  const reading = parsePaperAnswer(answer, now);
  if (!reading) throw new SarvamError("upstream", 200);
  return reading;
}
