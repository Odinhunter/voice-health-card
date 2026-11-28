import { t } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import { daysLeft, sortTimings, type Medicine, type Plan } from "@/lib/plan";
import styles from "../app.module.css";
import { CheckTag, Icon, L, TIMING_ICON } from "../ui";

type Course = { startedAt: number; now: number };

function MedicineRow({ m, lang, course }: { m: Medicine; lang: LanguageCode; course?: Course }) {
  const timings = sortTimings(m.timing);
  const left = course ? daysLeft(m, course.startedAt, course.now) : null;
  return (
    <div className={styles.med}>
      <div className={styles.medHead}>
        {/* Medicine names are shown exactly as written, never translated. */}
        <span className={styles.medName} lang="en">
          {m.name}
        </span>
        {m.strength ? (
          <span className={styles.medStrength} lang="en">
            {m.strength}
          </span>
        ) : (
          <span className={styles.chipMissing}>{t(lang, "notSaid")}</span>
        )}
        {m.nameStatus === "unclear" && <CheckTag lang={lang} />}
      </div>
      <div className={styles.chips}>
        {timings.length > 0 ? (
          timings.map((x) => (
            <span key={x} className={styles.chip}>
              <Icon name={TIMING_ICON[x]} size={16} />
              {t(lang, `timing.${x}`)}
            </span>
          ))
        ) : (
          <span className={styles.chipMissing}>
            <Icon name="clock" size={16} />
            {t(lang, "notSaid")}
          </span>
        )}
        {m.dose && (
          <span className={styles.chip} lang="en">
            {m.dose}
          </span>
        )}
        {m.food && <span className={styles.chip}>{t(lang, `food.${m.food}`)}</span>}
        {m.days !== null ? (
          <span className={styles.chip}>{m.days === 1 ? t(lang, "dayOne") : t(lang, "days", { n: m.days })}</span>
        ) : (
          <span className={styles.chipMissing}>
            {t(lang, "days", { n: "?" })} · {t(lang, "notSaid")}
          </span>
        )}
      </div>
      {m.days !== null && left !== null && (
        <div className={styles.course}>
          <progress className={styles.courseBar} max={m.days} value={m.days - left} />
          <span>{left === 0 ? t(lang, "courseDone") : t(lang, "daysLeft", { n: left })}</span>
        </div>
      )}
    </div>
  );
}

/** Problem / medicines / next step, as one card. */
export function PlanCard({ plan, lang, course }: { plan: Plan; lang: LanguageCode; course?: Course }) {
  const problem = lang === "en-IN" ? plan.problem : (plan.problemLocal ?? plan.problem);
  const next = lang === "en-IN" ? plan.nextStep : (plan.nextStepLocal ?? plan.nextStep);
  return (
    <div className={styles.card}>
      <div className={styles.row}>
        <span className={styles.rowTitle}>
          <L lang={lang} k="problem" />
        </span>
        <p className={styles.rowText}>{problem ?? t(lang, "notSaid")}</p>
      </div>
      <div className={styles.row}>
        <span className={styles.rowTitle}>
          <L lang={lang} k="medicines" />
        </span>
        {plan.medicines.length === 0 ? (
          <p className={styles.rowText}>{t(lang, "noMedicines")}</p>
        ) : (
          plan.medicines.map((m) => <MedicineRow key={m.id} m={m} lang={lang} course={course} />)
        )}
      </div>
      <div className={styles.row}>
        <span className={styles.rowTitle}>
          <L lang={lang} k="nextStep" />
        </span>
        <p className={styles.rowText}>{next ?? t(lang, "notSaid")}</p>
      </div>
    </div>
  );
}
