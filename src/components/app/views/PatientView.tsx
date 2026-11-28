import { useState, type FormEvent } from "react";
import { t } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import { PatientSchema, SEXES, type Patient, type Sex } from "@/lib/types";
import styles from "../app.module.css";
import { L } from "../ui";

/**
 * Name, age and sex for the doctor card. Typed, not spoken: speech-to-text
 * often gets names wrong, and this way the name never leaves the phone.
 */
export function PatientView({
  lang,
  patient,
  onSave,
}: {
  lang: LanguageCode;
  patient: Patient | null;
  onSave: (patient: Patient) => void;
}) {
  const [name, setName] = useState(patient?.name ?? "");
  const [age, setAge] = useState(patient?.age != null ? String(patient.age) : "");
  const [sex, setSex] = useState<Sex | null>(patient?.sex ?? null);

  const parsed = PatientSchema.safeParse({
    name,
    age: age.trim() === "" ? null : Number(age),
    sex,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (parsed.success) onSave(parsed.data);
  };

  return (
    <form className={styles.body} onSubmit={submit} noValidate>
      <h2 className={styles.sectionTitle}>
        <L lang={lang} k="patientDetails" />
      </h2>
      <p className={styles.smallNote}>{t(lang, "patientDetailsHint")}</p>

      <label className={styles.field}>
        <L lang={lang} k="patientName" />
        <input
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          autoComplete="off"
          required
        />
      </label>

      <label className={styles.field}>
        <L lang={lang} k="patientAge" />
        <input
          className={styles.input}
          value={age}
          onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 3))}
          inputMode="numeric"
          autoComplete="off"
        />
      </label>

      <fieldset className={styles.field}>
        <legend>
          <L lang={lang} k="patientSex" />
        </legend>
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

      <button type="submit" className={styles.primaryBtn} disabled={!parsed.success}>
        <L lang={lang} k="saveDetails" />
      </button>
    </form>
  );
}
