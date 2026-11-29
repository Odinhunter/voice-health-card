/**
 * Languages the patient can choose. Codes are the BCP-47 codes Sarvam uses.
 * Every non-English string in this app is machine-generated and still needs a
 * native speaker's review (see src/i18n/README.md).
 */
export const LANGUAGES = [
  { code: "hi-IN", html: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "bn-IN", html: "bn", name: "Bengali", native: "বাংলা" },
  { code: "mr-IN", html: "mr", name: "Marathi", native: "मराठी" },
  { code: "ta-IN", html: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", html: "te", name: "Telugu", native: "తెలుగు" },
  { code: "od-IN", html: "or", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "gu-IN", html: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "en-IN", html: "en", name: "English", native: "English" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [LanguageCode, ...LanguageCode[]];

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && (LANGUAGE_CODES as readonly string[]).includes(value);
}

/** The HTML lang value. Sarvam calls Odia "od-IN", but its ISO 639 code is "or". */
export function htmlLang(code: LanguageCode): string {
  return languageInfo(code).html;
}

export function languageInfo(code: LanguageCode) {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[LANGUAGES.length - 1];
}

/**
 * Sarvam voice per language. Bulbul v4 Flash has no Odia persona yet, so Odia
 * uses Bulbul v3. Checked against Sarvam's voice catalog on 28 Nov 2026.
 */
export const VOICES: Record<LanguageCode, { model: "bulbul:v4-flash" | "bulbul:v3"; speaker: string }> = {
  "hi-IN": { model: "bulbul:v4-flash", speaker: "ritu_hi_medical" },
  "bn-IN": { model: "bulbul:v4-flash", speaker: "roopa_bn_conversational" },
  "mr-IN": { model: "bulbul:v4-flash", speaker: "ritu_mr_narration" },
  "ta-IN": { model: "bulbul:v4-flash", speaker: "gokul_ta_narration" },
  "te-IN": { model: "bulbul:v4-flash", speaker: "kavitha_te_conversation" },
  "od-IN": { model: "bulbul:v3", speaker: "priya" },
  "gu-IN": { model: "bulbul:v4-flash", speaker: "pooja_gu_conversational" },
  "en-IN": { model: "bulbul:v4-flash", speaker: "ritu_en_medical" },
};

/**
 * How every voice speaks, shared by the server and the sample recordings:
 * normal pace (slower only lengthened the pauses), a steadier delivery than
 * Sarvam's default, and clean-up of English medicine names and numbers that
 * appear inside Indian-language sentences.
 */
export const VOICE_SETTINGS = { pace: 1.0, temperature: 0.45, enable_preprocessing: true } as const;
