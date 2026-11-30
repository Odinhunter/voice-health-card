/**
 * Generates the sample consultation's content and audio with Sarvam, so the
 * app can play real voices when no API key is set.
 * Run: npx tsx scripts/generate-sample.ts [--retranslate] [--revoice]
 * Lines whose text has not changed keep their existing audio, to save credits.
 * --revoice records the app's lines again (after a voice or setting change);
 * the doctor's recording and the patient's reply are kept.
 *
 * Writes:
 *  - src/lib/sample-content.json  problem and next step in each language (machine translated)
 *  - public/sample/*.mp3          the doctor's recording and the app's spoken lines
 *  - src/lib/sample-audio.json    which sentence each file says, per language
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LANGUAGES, VOICE_SETTINGS, VOICES, type LanguageCode } from "../src/lib/languages";
import { loadKey, sarvamJson } from "./sarvam-script-client";

const root = process.cwd();
const key = loadKey();

async function tts(text: string, language: LanguageCode, voice = VOICES[language]): Promise<Buffer> {
  const res = await sarvamJson<{ audios: string[] }>(key, "https://api.sarvam.ai/text-to-speech", {
    text,
    language_code: language,
    model: voice.model,
    speaker: voice.speaker,
    output_audio_codec: "mp3",
    speech_sample_rate: 24000,
    ...VOICE_SETTINGS,
  });
  return Buffer.from(res.audios[0], "base64");
}

async function translateContent(language: string, problem: string, nextStep: string) {
  type Chat = { choices: Array<{ message: { content: string } }> };
  const res = await sarvamJson<Chat>(key, "https://api.sarvam.ai/v1/chat/completions", {
    model: "sarvam-105b",
    max_tokens: 2000,
    reasoning_effort: null,
    messages: [
      {
        role: "system",
        content:
          `Translate both values into simple spoken ${language} for an older patient, in ${language} script. ` +
          `"problem" must be a short noun phrase with no verb (it is spoken inside the sentence "You have ___"). ` +
          `"nextStep" is a short instruction. No brackets. Keep everyday English medical words people use (like BP or sugar) if that is how people say it.`,
      },
      { role: "user", content: JSON.stringify({ problem, nextStep }) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "t",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["problem", "nextStep"],
          properties: { problem: { type: "string" }, nextStep: { type: "string" } },
        },
      },
    },
  });
  return JSON.parse(res.choices[0].message.content) as { problem: string; nextStep: string };
}

async function run() {
  // 1. Local wording for the sample problem and next step. Written before the
  // app modules are imported, because samplePlan() reads this file.
  const { SAMPLE_PROBLEM, SAMPLE_NEXT_STEP } = await import("../src/lib/sample-constants");
  const contentFile = path.join(root, "src/lib/sample-content.json");
  const previous = existsSync(contentFile)
    ? (JSON.parse(readFileSync(contentFile, "utf8")) as { content: Record<string, { problem: string; nextStep: string }> }).content
    : {};
  const content: Record<string, { problem: string; nextStep: string }> = {};
  for (const lang of LANGUAGES) {
    if (lang.code === "en-IN") continue;
    content[lang.code] =
      previous[lang.code] && !process.argv.includes("--retranslate")
        ? previous[lang.code]
        : await translateContent(lang.name, SAMPLE_PROBLEM, SAMPLE_NEXT_STEP);
    console.log(`content ${lang.code}: ${content[lang.code].problem} / ${content[lang.code].nextStep}`);
  }
  writeFileSync(
    contentFile,
    JSON.stringify({ _meta: { generatedBy: "scripts/generate-sample.ts", reviewedByNativeSpeaker: false }, content }, null, 2) + "\n",
  );

  // 2. Audio. Imported after step 1 so samplePlan() sees the new wording.
  const { samplePlan, samplePlanCorrected, SAMPLE_DOCTOR_TEXT, SAMPLE_REPLY_TEXT } = await import("../src/lib/sample");
  const { readbackText, reminderText } = await import("../src/lib/readback");
  const { t } = await import("../src/i18n");

  const outDir = path.join(root, "public/sample");
  mkdirSync(outDir, { recursive: true });
  const manifestFile = path.join(root, "src/lib/sample-audio.json");
  const oldManifest = existsSync(manifestFile)
    ? (JSON.parse(readFileSync(manifestFile, "utf8")) as { files: Record<string, string> }).files
    : {};
  const manifest: Record<string, string> = {};

  const doctorKey = `doctor|${SAMPLE_DOCTOR_TEXT}`;
  if (!(oldManifest[doctorKey] && existsSync(path.join(outDir, "doctor.mp3")))) {
    writeFileSync(path.join(outDir, "doctor.mp3"), await tts(SAMPLE_DOCTOR_TEXT, "hi-IN", { model: "bulbul:v4-flash", speaker: "rahul_hi_conversational" }));
    console.log("audio doctor.mp3");
  }
  manifest[doctorKey] = "/sample/doctor.mp3";

  const replyKey = `reply|${SAMPLE_REPLY_TEXT}`;
  if (!(oldManifest[replyKey] && existsSync(path.join(outDir, "reply.mp3")))) {
    writeFileSync(path.join(outDir, "reply.mp3"), await tts(SAMPLE_REPLY_TEXT, "hi-IN", { model: "bulbul:v4-flash", speaker: "kavya_hi_conversational" }));
    console.log("audio reply.mp3");
  }
  manifest[replyKey] = "/sample/reply.mp3";

  for (const lang of LANGUAGES) {
    const plan = samplePlan(lang.code);
    const lines: Record<string, string> = {
      readback: readbackText(plan, lang.code),
      "readback-fixed": readbackText(samplePlanCorrected(lang.code), lang.code),
      saved: t(lang.code, "say.saved"),
      hello: t(lang.code, "say.hello"),
      couldnothear: t(lang.code, "say.couldNotHear"),
      whattochange: t(lang.code, "say.whatToChange"),
    };
    for (const m of plan.medicines) lines[`reminder-${m.name.toLowerCase()}`] = reminderText(m, lang.code);
    for (const [name, text] of Object.entries(lines)) {
      const file = `${lang.code}-${name}.mp3`;
      const manifestKey = `${lang.code}|${text}`;
      if (process.argv.includes("--revoice") || oldManifest[manifestKey] !== `/sample/${file}` || !existsSync(path.join(outDir, file))) {
        writeFileSync(path.join(outDir, file), await tts(text, lang.code));
        console.log(`audio ${file}`);
      }
      manifest[manifestKey] = `/sample/${file}`;
    }
  }
  writeFileSync(
    manifestFile,
    JSON.stringify({ _meta: { generatedBy: "scripts/generate-sample.ts" }, files: manifest }, null, 2) + "\n",
  );
}

run().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
