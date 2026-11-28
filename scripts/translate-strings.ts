/**
 * Generates the non-English UI strings from src/i18n/en.ts using Sarvam's LLM.
 * Run: npx tsx scripts/translate-strings.ts [--all] [hi-IN bn-IN ...]
 * By default only strings missing from a language file are translated, so
 * earlier output (and any review) is kept. --all retranslates everything.
 *
 * Output goes to src/i18n/locales/<code>.json, marked as not yet reviewed by a
 * native speaker. Placeholders like {name} are checked after translation and
 * any string that loses one is retried, then left in English if it still fails.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { en, type StringKey } from "../src/i18n/en";
import { LANGUAGES, type LanguageCode } from "../src/lib/languages";
import { loadKey, sarvamJson } from "./sarvam-script-client";

const placeholders = (s: string) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(",");

type Chat = { choices: Array<{ message: { content: string | null }; finish_reason: string }> };

async function translate(key: string, language: string, source: Partial<Record<StringKey, string>>) {
  const keys = Object.keys(source) as StringKey[];
  const schema = {
    type: "object",
    additionalProperties: false,
    required: keys,
    properties: Object.fromEntries(keys.map((k) => [k, { type: "string" }])),
  };
  const res = await sarvamJson<Chat>(key, "https://api.sarvam.ai/v1/chat/completions", {
    model: "sarvam-105b",
    max_tokens: 16000,
    reasoning_effort: null,
    messages: [
      {
        role: "system",
        content:
          `Translate the values of the JSON object from English into ${language}. ` +
          `This is a voice app for older patients in India who may read little. ` +
          `Use simple, everyday spoken ${language}, the way a friendly local health worker talks. ` +
          `Keys starting with "say." are spoken aloud as fragments that are joined together, so keep them short and natural to hear. ` +
          `Keep every word inside {curly braces} exactly as it is, untranslated. ` +
          `Keep medicine names in English letters. Write in the ${language} script. Return the same keys.`,
      },
      { role: "user", content: JSON.stringify(source) },
    ],
    response_format: { type: "json_schema", json_schema: { name: "strings", strict: true, schema } },
  });
  const choice = res.choices[0];
  if (choice.finish_reason !== "stop" || !choice.message.content) {
    throw new Error(`Translation stopped early (${choice.finish_reason}).`);
  }
  return JSON.parse(choice.message.content) as Record<string, unknown>;
}

async function run() {
  const key = loadKey();
  const args = process.argv.slice(2);
  const all = args.includes("--all");
  const wanted = args.filter((a) => a !== "--all");
  const targets = LANGUAGES.filter((l) => l.code !== "en-IN" && (wanted.length === 0 || wanted.includes(l.code)));
  const outDir = path.join(process.cwd(), "src/i18n/locales");
  mkdirSync(outDir, { recursive: true });

  for (const lang of targets) {
    const file = path.join(outDir, `${lang.code}.json`);
    const existing: Partial<Record<StringKey, string>> =
      !all && existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { strings: Partial<Record<StringKey, string>> }).strings : {};
    const result: Partial<Record<StringKey, string>> = {};
    let pending: Partial<Record<StringKey, string>> = {};
    for (const k of Object.keys(en) as StringKey[]) {
      if (existing[k] && existing[k] !== en[k]) result[k] = existing[k];
      else pending[k] = en[k];
    }
    const toTranslate = Object.keys(pending).length;
    for (let attempt = 1; attempt <= 3 && Object.keys(pending).length > 0; attempt++) {
      const out = await translate(key, lang.name, pending);
      const failed: Partial<Record<StringKey, string>> = {};
      for (const k of Object.keys(pending) as StringKey[]) {
        const value = out[k];
        if (typeof value === "string" && value.trim() && placeholders(value) === placeholders(en[k])) {
          result[k] = value.trim();
        } else {
          failed[k] = en[k];
        }
      }
      pending = failed;
    }
    const leftInEnglish = Object.keys(pending);
    const output = {
      _meta: {
        language: lang.code as LanguageCode,
        generatedBy: "Sarvam sarvam-105b via scripts/translate-strings.ts",
        generatedOn: new Date().toISOString().slice(0, 10),
        reviewedByNativeSpeaker: false,
        leftInEnglish,
      },
      strings: Object.fromEntries((Object.keys(en) as StringKey[]).map((k) => [k, result[k] ?? pending[k] ?? en[k]])),
    };
    writeFileSync(file, JSON.stringify(output, null, 2) + "\n");
    console.log(`${lang.code}: ${toTranslate - leftInEnglish.length} newly translated, ${leftInEnglish.length} left in English`);
  }
}

run().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
