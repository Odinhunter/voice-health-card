"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { t } from "@/i18n";
import { Icon } from "@/components/app/ui";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import {
  ageFrom,
  MAX_AGE,
  PersonInputSchema,
  RELATIONS,
  SEXES,
  type Person,
  type PersonInput,
  type Relation,
  type Sex,
  validBirthDate,
} from "@/lib/people";
import styles from "./people.module.css";

/** The relations most families need; the rest are one tap away under "More". */
const COMMON_RELATIONS: Relation[] = ["mother", "father", "spouse", "son", "daughter"];

/** Today as YYYY-MM-DD in the phone's own time zone, the latest birthday the picker allows. */
function isoDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Typed, not spoken: speech-to-text often gets names wrong, and this way
 * names never leave the phone.
 *
 * The phone holder gives three things, all required: name, birthday and sex
 * (the health history and the doctor card depend on age and sex). For anyone
 * else only the name is required, and age is asked rather than a birthday,
 * because many families don't know a parent's exact birthday.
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
  onInterview,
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
  /** Onboarding only: a card under the fields that saves and starts the health-history interview. */
  onInterview?: (input: PersonInput) => void;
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
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? "");
  // Read once: the picker's limits only need to be right to the day.
  const [today] = useState(() => Date.now());

  const parsed = PersonInputSchema.safeParse({
    name,
    relation: owner ? "self" : relation,
    language,
    age: owner ? null : age.trim() === "" ? null : Number(age),
    birthDate: owner && birthDate ? birthDate : null,
    sex,
  });
  // The phone holder must give all three; for others the name is enough.
  const ready = parsed.success && (!owner || (validBirthDate(birthDate, today) && sex !== null));
  const input = ready && parsed.success ? parsed.data : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (input) onSubmit(input);
  };

  const sexTiles = (
    <fieldset className={styles.field}>
      <legend className={styles.label}>{t(lang, "patientSex")}</legend>
      <div className={styles.tiles}>
        {SEXES.map((s) => (
          <button
            key={s}
            type="button"
            className={sex === s ? styles.tileOn : styles.tile}
            aria-pressed={sex === s}
            onClick={() => setSex(owner ? s : sex === s ? null : s)}
          >
            {t(lang, `sex.${s}`)}
          </button>
        ))}
      </div>
    </fieldset>
  );
  const first = name.trim().split(/\s+/)[0] ?? "";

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

        {owner ? (
          <>
            <label className={styles.field} htmlFor={`${id}-birth`}>
              <span className={styles.label}>{t(lang, "birthdayLabel")}</span>
              <input
                id={`${id}-birth`}
                className={`${styles.input} ${styles.dateInput}`}
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                min={`${new Date(today).getFullYear() - MAX_AGE}-01-01`}
                max={isoDay(today)}
                autoComplete="bday"
                required
              />
            </label>
            {sexTiles}
          </>
        ) : (
          /* Age and sex help the doctor; both can be left empty. */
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
            {sexTiles}
          </section>
        )}

        {onInterview && (
          <button
            type="button"
            className={styles.invite}
            disabled={!input}
            onClick={() => input && onInterview(input)}
          >
            <span className={styles.inviteIcon}>
              <Icon name="phone" size={22} />
            </span>
            <span className={styles.inviteText}>
              <span className={styles.inviteTitle}>
                {first ? t(lang, "onb.hxTitle", { name: first }) : t(lang, "onb.hxTitleYou")}
              </span>
              <span className={styles.inviteNote}>{t(lang, "onb.hxNote")}</span>
            </span>
            <Icon name="chevron" size={20} className={styles.inviteChevron} />
          </button>
        )}
      </div>

      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={!ready}>
          {submitLabel}
        </button>
        {extra}
      </div>
    </form>
  );
}
