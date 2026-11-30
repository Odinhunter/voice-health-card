"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { t } from "@/i18n";
import {
  htmlLang,
  languageInfo,
  LANGUAGES,
  type LanguageCode,
} from "@/lib/languages";
import {
  ageFrom,
  PersonInputSchema,
  RELATIONS,
  SEXES,
  type Person,
  type PersonInput,
  type Relation,
  type Sex,
} from "@/lib/people";
import styles from "./people.module.css";

/** The relations most families need; the rest are one tap away under "More". */
const COMMON_RELATIONS: Relation[] = [
  "mother",
  "father",
  "spouse",
  "son",
  "daughter",
];

/**
 * Name, relation, language, age and sex. Typed, not spoken: speech-to-text
 * often gets names wrong, and this way names never leave the phone.
 * Only the name is required.
 */
export function PersonForm({
  lang,
  initial,
  owner = false,
  defaultLanguage,
  submitLabel,
  onSubmit,
  extra,
  askLanguage = true,
}: {
  /** Language of the screens. */
  lang: LanguageCode;
  initial?: Person | null;
  /** The phone holder: relation is always "self", so it is not asked. */
  owner?: boolean;
  defaultLanguage: LanguageCode;
  submitLabel: string;
  onSubmit: (input: PersonInput) => void;
  /** Extra buttons under the submit button (skip, remove). */
  extra?: ReactNode;
  /** False where the language was just chosen (onboarding's "you" step). */
  askLanguage?: boolean;
}) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? "");
  // Nothing is chosen for them: "other" until a relation is tapped.
  const [relation, setRelation] = useState<Relation>(
    owner ? "self" : (initial?.relation ?? "other"),
  );
  const [allRelations, setAllRelations] = useState(
    () => !!initial && !COMMON_RELATIONS.includes(initial.relation),
  );
  const [changeLanguage, setChangeLanguage] = useState(false);
  const [language, setLanguage] = useState<LanguageCode>(
    initial?.language ?? defaultLanguage,
  );
  const [age, setAge] = useState(() => {
    const years = initial ? ageFrom(initial.birthYear, Date.now()) : null;
    return years === null ? "" : String(years);
  });
  const [sex, setSex] = useState<Sex | null>(initial?.sex ?? null);

  const parsed = PersonInputSchema.safeParse({
    name,
    relation: owner ? "self" : relation,
    language,
    age: age.trim() === "" ? null : Number(age),
    sex,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (parsed.success) onSubmit(parsed.data);
  };

  return (
    <form
      className={styles.form}
      onSubmit={submit}
      noValidate
      lang={htmlLang(lang)}
    >
      <label className={styles.field} htmlFor={`${id}-name`}>
        <span className={styles.label}>{t(lang, "patientName")}</span>
        <input
          id={`${id}-name`}
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          autoComplete={owner ? "name" : "off"}
          autoCapitalize="words"
          enterKeyHint="next"
          required
        />
      </label>

      {!owner && (
        <fieldset className={styles.field}>
          <legend className={styles.label}>{t(lang, "relationLabel")}</legend>
          <div className={styles.chips}>
            {(allRelations
              ? RELATIONS.filter((r) => r !== "self")
              : COMMON_RELATIONS
            ).map((r) => (
              <button
                key={r}
                type="button"
                className={relation === r ? styles.chipOn : styles.chip}
                aria-pressed={relation === r}
                onClick={() => setRelation(r)}
              >
                {t(lang, `relation.${r}`)}
              </button>
            ))}
            {!allRelations && (
              <button
                type="button"
                className={styles.chip}
                onClick={() => setAllRelations(true)}
              >
                {t(lang, "more")}
              </button>
            )}
          </div>
        </fieldset>
      )}

      {askLanguage && (
        <fieldset className={styles.field}>
          <legend className={styles.label}>
            {t(lang, owner ? "languageYou" : "languageLabel")}
          </legend>
          <div className={styles.chips}>
            {!changeLanguage && (
              <span
                className={styles.langCurrent}
                lang={languageInfo(language).html}
              >
                {languageInfo(language).native}
              </span>
            )}
            {changeLanguage &&
              LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  className={language === l.code ? styles.chipOn : styles.chip}
                  aria-pressed={language === l.code}
                  onClick={() => setLanguage(l.code)}
                >
                  <span lang={l.html}>{l.native}</span>
                </button>
              ))}
            {!changeLanguage && (
              <button
                type="button"
                className={styles.chip}
                onClick={() => setChangeLanguage(true)}
              >
                {t(lang, "change")}
              </button>
            )}
          </div>
        </fieldset>
      )}

      <div className={styles.row}>
        <label className={styles.field} htmlFor={`${id}-age`}>
          <span className={styles.label}>{t(lang, "patientAge")}</span>
          <input
            id={`${id}-age`}
            className={styles.inputShort}
            value={age}
            onChange={(e) =>
              setAge(e.target.value.replace(/\D/g, "").slice(0, 3))
            }
            inputMode="numeric"
            autoComplete="off"
          />
        </label>
        <fieldset className={styles.field}>
          <legend className={styles.label}>{t(lang, "patientSex")}</legend>
          <div className={styles.segment}>
            {SEXES.map((s) => (
              <button
                key={s}
                type="button"
                className={sex === s ? styles.segmentOn : styles.segmentBtn}
                aria-pressed={sex === s}
                onClick={() => setSex(sex === s ? null : s)}
              >
                {t(lang, `sex.${s}`)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={styles.actions}>
        <button
          type="submit"
          className={styles.submit}
          disabled={!parsed.success}
        >
          {submitLabel}
        </button>
        {extra}
      </div>
    </form>
  );
}
