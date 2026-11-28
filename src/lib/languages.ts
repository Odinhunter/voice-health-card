/**
 * Languages the patient can choose. Codes are the BCP-47 codes Sarvam uses.
 * Every non-English string in this app is machine-generated and still needs a
 * native speaker's review (see src/i18n/README.md).
 */
export const LANGUAGES = [
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "en-IN", name: "English", native: "English" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [LanguageCode, ...LanguageCode[]];

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && (LANGUAGE_CODES as readonly string[]).includes(value);
}

export function languageInfo(code: LanguageCode) {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[LANGUAGES.length - 1];
}

/**
 * Sarvam voice per language. Bulbul v4 Flash has no Odia persona yet, so Odia
 * uses Bulbul v3. Checked against Sarvam's voice catalog on 28 Nov 2026.
 */
export const VOICES: Record<LanguageCode, { model: "bulbul:v4-flash" | "bulbul:v3"; speaker: string }> = {
  "hi-IN": { model: "bulbul:v4-flash", speaker: "roopa_hi_conversational" },
  "bn-IN": { model: "bulbul:v4-flash", speaker: "roopa_bn_conversational" },
  "mr-IN": { model: "bulbul:v4-flash", speaker: "ishita_mr_conversational" },
  "ta-IN": { model: "bulbul:v4-flash", speaker: "gokul_ta_narration" },
  "te-IN": { model: "bulbul:v4-flash", speaker: "kavitha_te_conversation" },
  "od-IN": { model: "bulbul:v3", speaker: "priya" },
  "en-IN": { model: "bulbul:v4-flash", speaker: "aparna_en_companion" },
};
