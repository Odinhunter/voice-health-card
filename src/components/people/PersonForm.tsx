"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { t } from "@/i18n";
import { htmlLang, type LanguageCode } from "@/lib/languages";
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
const COMMON_RELATIONS: Relation[] = ["mother", "father", "spouse", "son", "daughter"];

/**
 * Name, relation, and (optionally) age and sex. Typed, not spoken:
 * speech-to-text often gets names wrong, and this way names never leave the
 * phone. Only the name is required.
 *
 * No language question: one phone, one language. Everyone on this phone uses
 * the language chosen at set-up, because the phone holder is the one reading.
 */
export function PersonForm({
  lang,
  initial,
  owner = false,
  language,
  submitLabel,
  onSubmit,
  extra,
}: {
  /** Language of the screens. */
  lang: LanguageCode;
  initial?: Person | null;
  /** The phone holder: relation is always "self", so it is not asked. */
  owner?: boolean;
  /** The phone's language, given to everyone on it. */
  language: LanguageCode;
  submitLabel: string;
  onSubmit: (input: PersonInput) => void;
  /** Extra buttons under the submit button (skip, remove). */
  extra?: ReactNode;
}) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? "");
  // Nothing is chosen for them: "other" until a relation is tapped.
  const [relation, setRelation] = useState<Relation>(owner ? "self" : (initial?.relation ?? "other"));
  const [allRelations, setAllRelations] = useState(() => !!initial && !COMMON_RELATIONS.includes(initial.relation));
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

  const relations = allRelations ? RELATIONS.filter((r) => r !== "self") : COMMON_RELATIONS;

  return (
    <form className={styles.form} onSubmit={submit} noValidate lang={htmlLang(lang)}>
      <div className={styles.fields}>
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
            <div className={styles.tiles}>
              {relations.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={relation === r ? styles.tileOn : styles.tile}
                  aria-pressed={relation === r}
                  onClick={() => setRelation(r)}
                >
                  {t(lang, `relation.${r}`)}
                </button>
              ))}
              {!allRelations && (
                <button type="button" className={styles.tileMore} onClick={() => setAllRelations(true)}>
                  {t(lang, "more")}
                </button>
              )}
            </div>
          </fieldset>
        )}

        {/* Age and sex help the doctor; both can be left empty. */}
        <section className={styles.optional} aria-labelledby={`${id}-opt`}>
          <h2 id={`${id}-opt`} className={styles.optionalTitle}>
            {t(lang, "optionalForDoctor")}
          </h2>
          <label className={styles.field} htmlFor={`${id}-age`}>
            <span className={styles.label}>{t(lang, "ageLabel")}</span>
            <span className={styles.unitBox}>
              <input
                id={`${id}-age`}
                className={styles.unitInput}
                value={age}
                onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 3))}
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="done"
              />
              <span className={styles.unit} aria-hidden="true">
                {t(lang, "yearsUnit")}
              </span>
            </span>
          </label>
          <fieldset className={styles.field}>
            <legend className={styles.label}>{t(lang, "patientSex")}</legend>
            <div className={styles.tiles}>
              {SEXES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={sex === s ? styles.tileOn : styles.tile}
                  aria-pressed={sex === s}
                  onClick={() => setSex(sex === s ? null : s)}
                >
                  {t(lang, `sex.${s}`)}
                </button>
              ))}
            </div>
          </fieldset>
        </section>
      </div>

      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={!parsed.success}>
          {submitLabel}
        </button>
        {extra}
      </div>
    </form>
  );
}
