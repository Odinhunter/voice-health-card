import { t } from "@/i18n";
import { PersonSwitch } from "@/components/people/PersonSwitch";
import { formatTime } from "@/lib/format";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Person } from "@/lib/people";
import { TIMINGS } from "@/lib/plan";
import { dosesForDay, nextDose, type Dose } from "@/lib/schedule";
import type { DoseTaken, MealTimes, Visit } from "@/lib/types";
import styles from "../app.module.css";
import { both, CheckTag, Icon, L, TimeTile } from "../ui";

/** What to take now and the rest of today, for the person whose card is open. */
export function TodayView({
  lang,
  people,
  active,
  visits,
  taken,
  meals,
  now,
  onPick,
  onHear,
  onTaken,
  isJustTaken,
}: {
  /** The person's own language: they are the one taking the medicine. */
  lang: LanguageCode;
  people: Person[];
  active: Person | null;
  visits: Visit[];
  taken: DoseTaken[];
  meals: MealTimes;
  now: number;
  onPick: (id: string) => void;
  onHear: (dose: Dose) => void;
  onTaken: (dose: Dose) => void;
  /** True for a dose marked taken a moment ago; only that tick is drawn. */
  isJustTaken: (key: string) => boolean;
}) {
  const next = nextDose(visits, taken, now, meals);
  const doneKeys = new Set(taken.map((d) => d.key));
  const today = dosesForDay(visits, now, meals);
  const doneCount = today.filter((d) => doneKeys.has(d.key)).length;
  // Today's doses in the order of the day, one group per part of the day.
  const slots = TIMINGS.map((timing) => ({ timing, doses: today.filter((d) => d.timing === timing) })).filter((s) => s.doses.length > 0);

  return (
    <div className={styles.body} lang={htmlLang(lang)}>
      <PersonSwitch lang={lang} people={people} active={active} onPick={onPick} label={t(lang, "whoIsThisFor")} />

      {next ? (
        <section className={`${styles.doseCard} ${styles.timed}`} data-time={next.dose.timing} aria-labelledby="next-dose">
          <p className={styles.doseWhen}>
            <TimeTile timing={next.dose.timing} />
            <span>
              {t(lang, "nextDose")} · {next.tomorrow && <>{t(lang, "tomorrow")} · </>}
              {t(lang, `timing.${next.dose.timing}`)} · {formatTime(next.dose.at, lang)}
            </span>
          </p>
          <h2 id="next-dose" className={styles.doseName} lang="en">
            {next.dose.medicine.name}
            {next.dose.medicine.strength && <span className={styles.doseStrength}>{next.dose.medicine.strength}</span>}
          </h2>
          {(next.dose.medicine.food || next.dose.medicine.nameStatus === "unclear") && (
            <p className={styles.doseMeta}>
              {next.dose.medicine.food && <span>{t(lang, `food.${next.dose.medicine.food}`)}</span>}
              {next.dose.medicine.nameStatus === "unclear" && <CheckTag lang={lang} />}
            </p>
          )}
          <div className={styles.doseActions}>
            <button type="button" className={styles.secondaryBtn} onClick={() => onHear(next.dose)}>
              <Icon name="speaker" />
              <L lang={lang} k="hearIt" />
            </button>
            <button type="button" className={styles.primaryBtn} onClick={() => onTaken(next.dose)} disabled={next.tomorrow}>
              <Icon name="check" />
              <L lang={lang} k="taken" />
            </button>
          </div>
        </section>
      ) : (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <Icon name={visits.length === 0 ? "pill" : "check"} size={32} />
          </span>
          <p>{t(lang, visits.length === 0 ? "noMedicines" : "allDoneToday")}</p>
        </div>
      )}

      {today.length > 0 && (
        <section aria-labelledby="today-list">
          <h2 id="today-list" className={styles.sectionHead}>
            <span>{t(lang, "todayMedicines")}</span>
            <span className={styles.count} aria-label={`${doneCount} / ${today.length}`}>
              {doneCount}/{today.length}
            </span>
          </h2>
          <div className={styles.slots}>
            {slots.map(({ timing, doses }) => {
              const slotDone = doses.filter((d) => doneKeys.has(d.key)).length;
              return (
                <section key={timing} className={styles.timed} data-time={timing} aria-labelledby={`slot-${timing}`}>
                  <h3 id={`slot-${timing}`} className={styles.slotHead}>
                    <TimeTile timing={timing} size="sm" />
                    <span className={styles.slotName}>{t(lang, `timing.${timing}`)}</span>
                    {slotDone === doses.length ? (
                      <span className={styles.slotDone}>
                        <Icon name="check" size={16} />
                        {t(lang, "taken")}
                      </span>
                    ) : (
                      <span className={styles.slotCount} aria-label={`${slotDone} / ${doses.length}`}>
                        {slotDone}/{doses.length}
                      </span>
                    )}
                  </h3>
                  <ul className={styles.slotList}>
                    {doses.map((d) => {
                      const done = doneKeys.has(d.key);
                      return (
                        <li key={d.key} className={done ? styles.doseRowTaken : styles.doseRow}>
                          <span className={styles.doseRowText}>
                            <span className={styles.doseRowName} lang="en">
                              {d.medicine.name}
                              {d.medicine.strength && <span className={styles.medStrength}> {d.medicine.strength}</span>}
                            </span>
                            {d.medicine.nameStatus === "unclear" && (
                              <span className={styles.rowFlag}>
                                <CheckTag lang={lang} />
                              </span>
                            )}
                            <span className={styles.doseRowMeta}>
                              {formatTime(d.at, lang)}
                              {d.medicine.food && <> · {t(lang, `food.${d.medicine.food}`)}</>}
                            </span>
                          </span>
                          {done ? (
                            <span className={isJustTaken(d.key) ? styles.doneMark : styles.doneMarkStill} role="img" aria-label={both(lang, "taken")}>
                              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                                <path d="M5 12.5l4.5 4.5L19 7.5" />
                              </svg>
                            </span>
                          ) : (
                            <button type="button" className={styles.takeBtn} onClick={() => onTaken(d)} aria-label={`${both(lang, "taken")}: ${d.medicine.name}`}>
                              {t(lang, "taken")}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
