import { t } from "@/i18n";
import { formatTime } from "@/lib/format";
import type { LanguageCode } from "@/lib/languages";
import { dosesForDay, nextDose, type Dose } from "@/lib/schedule";
import type { DoseTaken, MealTimes, Visit } from "@/lib/types";
import styles from "../app.module.css";
import { Icon, L, TIMING_ICON } from "../ui";

export function TodayView({
  lang,
  visits,
  taken,
  meals,
  now,
  onHear,
  onTaken,
}: {
  lang: LanguageCode;
  visits: Visit[];
  taken: DoseTaken[];
  meals: MealTimes;
  now: number;
  onHear: (dose: Dose) => void;
  onTaken: (dose: Dose) => void;
}) {
  const next = nextDose(visits, taken, now, meals);
  const doneKeys = new Set(taken.map((d) => d.key));
  const today = dosesForDay(visits, now, meals);

  return (
    <div className={styles.body}>
      <h2 className={styles.sectionTitle}>
        <L lang={lang} k="nextDose" />
      </h2>
      {next ? (
        <div className={styles.dose}>
          <p className={styles.doseWhen}>
            <Icon name={TIMING_ICON[next.dose.timing]} />
            {next.tomorrow && <>{t(lang, "tomorrow")} · </>}
            {formatTime(next.dose.at, lang)} · {t(lang, `timing.${next.dose.timing}`)}
            {next.dose.medicine.food && <> · {t(lang, `food.${next.dose.medicine.food}`)}</>}
          </p>
          <p className={styles.doseName} lang="en">
            {next.dose.medicine.name}
          </p>
          <p className={styles.medStrength} lang="en">
            {next.dose.medicine.strength ?? t(lang, "notSaid")}
          </p>
          <div className={styles.doseActions}>
            <button type="button" className={styles.secondaryBtn} onClick={() => onHear(next.dose)}>
              <Icon name="speaker" />
              <L lang={lang} k="hearIt" />
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => onTaken(next.dose)}
              disabled={next.tomorrow}
            >
              <Icon name="check" />
              <L lang={lang} k="taken" />
            </button>
          </div>
        </div>
      ) : (
        <p className={styles.empty}>{t(lang, visits.length === 0 ? "noMedicines" : "allDoneToday")}</p>
      )}

      {today.length > 0 && (
        <>
          <h2 className={styles.sectionTitle}>
            <L lang={lang} k="todayMedicines" />
          </h2>
          <ul className={styles.list}>
            {today.map((d) => {
              const done = doneKeys.has(d.key);
              return (
                <li key={d.key} className={done ? styles.doseRowTaken : styles.doseRow}>
                  <span className={styles.label}>
                    <span className={styles.native} lang="en">
                      {d.medicine.name} {d.medicine.strength ?? ""}
                    </span>
                    <span className={styles.caption}>
                      {formatTime(d.at, lang)} · {t(lang, `timing.${d.timing}`)}
                    </span>
                  </span>
                  {done ? (
                    <Icon name="check" />
                  ) : (
                    <button type="button" className={styles.iconBtn} onClick={() => onTaken(d)}>
                      {t(lang, "taken")}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
