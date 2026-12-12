"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { t } from "@/i18n";
import { Icon } from "@/components/app/ui";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import {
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
import { birthdayDoubt, impliedSex, relationForSex, relationKey } from "@/lib/relations";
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
 * Everyone gives three things, all required: name, birthday and sex (the
 * health history and the doctor card depend on age and sex). Family members
 * also pick a relation.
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
  holder = null,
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
  /** Set-up and adding someone new: a card under the fields that saves them and starts the health-history interview. */
  onInterview?: (input: PersonInput) => void;
  /** The phone holder, to check a birthday against the relation (a mother younger than them). */
  holder?: (Pick<Person, "birthDate" | "birthYear"> & { name: string }) | null;
}) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? "");
  // Nothing is chosen for them: "other" until a relation is tapped.
  const [relation, setRelation] = useState<Relation>(owner ? "self" : (initial?.relation ?? "other"));
  const [allRelations, setAllRelations] = useState(() => !!initial && !COMMON_RELATIONS.includes(initial.relation));
  const [sex, setSex] = useState<Sex | null>(initial?.sex ?? null);
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? "");
  // Read once: the picker's limits only need to be right to the day.
  const [today] = useState(() => Date.now());

  const parsed = PersonInputSchema.safeParse({
    name,
    relation: owner ? "self" : relation,
    language,
    age: null,
    birthDate: birthDate || null,
    sex,
  });
  // Everyone gives all three: name, birthday and sex.
  const ready = parsed.success && validBirthDate(birthDate, today) && sex !== null;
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
            onClick={() => {
              setSex(s);
              // "Mother" and then Male: they meant Father.
              setRelation((r) => relationForSex(r, s));
            }}
          >
            {t(lang, `sex.${s}`)}
          </button>
        ))}
      </div>
    </fieldset>
  );
  const first = name.trim().split(/\s+/)[0] ?? "";
  // A birthday that does not fit the relation gets a second look (never a block: usually a typo in the year).
  const doubt = !owner && validBirthDate(birthDate, today) ? birthdayDoubt(relation, birthDate, holder, today) : null;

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
                  onClick={() => {
                    setRelation(r);
                    // Mother, father, son, daughter already say the sex: one tap fewer.
                    const implied = impliedSex(r);
                    if (implied) setSex(implied);
                  }}
                >
                  {/* "Brother or sister" reads "Brother" once Male is chosen. */}
                  {t(lang, relationKey(r, sex))}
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
            autoComplete={owner ? "bday" : "off"}
            aria-describedby={doubt ? `${id}-doubt` : undefined}
            required
          />
        </label>
        {doubt && (
          <p id={`${id}-doubt`} className={styles.doubt} role="status">
            {t(lang, "birthdayDoubt", { name: first || "?", age: doubt.age, you: doubt.holderAge })}
          </p>
        )}
        {sexTiles}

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
