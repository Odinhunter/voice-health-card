import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { t } from "@/i18n";
import { LANGUAGE_CODES } from "@/lib/languages";
import { PlanSchema } from "@/lib/plan";
import { readbackText, reminderText } from "@/lib/readback";
import { SAMPLE_DOCTOR_TEXT, SAMPLE_REPLY_TEXT, sampleEarlierVisit, sampleHistory, samplePlan, samplePlanCorrected } from "@/lib/sample";
import manifest from "@/lib/sample-audio.json";

const files = (manifest as { files: Record<string, string> }).files;

describe("sample consultation", () => {
  it("is a valid plan in every language", () => {
    for (const code of LANGUAGE_CODES) expect(PlanSchema.safeParse(samplePlan(code)).success).toBe(true);
    for (const code of LANGUAGE_CODES) expect(PlanSchema.safeParse(sampleEarlierVisit(Date.now(), "p1", code).plan).success).toBe(true);
    for (const code of LANGUAGE_CODES) for (const v of sampleHistory(Date.now(), "p1", code)) expect(PlanSchema.safeParse(v.plan).success).toBe(true);
  });

  it("has recorded audio for exactly the sentences the app will say", () => {
    // If this fails, wording changed: run `npx tsx scripts/generate-sample.ts`.
    expect(files[`doctor|${SAMPLE_DOCTOR_TEXT}`]).toBe("/sample/doctor.mp3");
    expect(files[`reply|${SAMPLE_REPLY_TEXT}`]).toBe("/sample/reply.mp3");
    for (const code of LANGUAGE_CODES) {
      const plan = samplePlan(code);
      const lines = [readbackText(plan, code), readbackText(samplePlanCorrected(code), code), t(code, "say.saved"), t(code, "say.couldNotHear"), t(code, "say.whatToChange")];
      for (const m of plan.medicines) lines.push(reminderText(m, code));
      for (const line of lines) expect(files[`${code}|${line}`], `${code}: ${line}`).toBeTruthy();
    }
  });

  it("every audio file in the manifest exists", () => {
    for (const url of Object.values(files)) {
      expect(existsSync(path.join(process.cwd(), "public", url)), url).toBe(true);
    }
  });
});
