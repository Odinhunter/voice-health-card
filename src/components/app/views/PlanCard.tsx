"use client";

import { useEffect, useRef } from "react";
import { t } from "@/i18n";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import { daysLeft, sortTimings, type Medicine, type Plan } from "@/lib/plan";
import styles from "../app.module.css";
import { CheckTag, Icon, L, TIMING_ICON } from "../ui";

type Course = { startedAt: number; now: number };

/** Days used out of the course, drawn to its real length. */
function CourseBar({ total, left, lang }: { total: number; left: number; lang: LanguageCode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.style.setProperty("--done", String(total === 0 ? 1 : (total - left) / total));
  });
  // A bar with nothing on it reads as broken: show it once the course has begun.
  const started = left < total;
  return (
    <div className={styles.course}>
      {started && (
        <div ref={ref} className={styles.courseTrack} aria-hidden="true">
          <span className={styles.courseFill} />
        </div>
      )}
      <span className={styles.courseText}>{left === 0 ? t(lang, "courseDone") : t(lang, "daysLeft", { n: left })}</span>
    </div>
  );
}

function MedicineRow({ m, lang, course }: { m: Medicine; lang: LanguageCode; course?: Course }) {
  const timings = sortTimings(m.timing);
  const left = course ? daysLeft(m, course.startedAt, course.now) : null;
  return (
    <li className={styles.med}>
      <div className={styles.medHead}>
        <span className={styles.medIcon} aria-hidden="true">
          <Icon name="pill" size={20} />
        </span>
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
      <div className={styles.chips} lang={htmlLang(lang)}>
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
      {m.days !== null && left !== null && <CourseBar total={m.days} left={left} lang={lang} />}
    </li>
  );
}

/** Problem, medicines and next step, as one grouped card. */
export function PlanCard({
  plan,
  lang,
  course,
  heading: H = "h2",
}: {
  plan: Plan;
  lang: LanguageCode;
  course?: Course;
  /** h3 when the card is shown inside another page (the front page's preview). */
  heading?: "h2" | "h3";
}) {
  const problem = lang === "en-IN" ? plan.problem : (plan.problemLocal ?? plan.problem);
  const next = lang === "en-IN" ? plan.nextStep : (plan.nextStepLocal ?? plan.nextStep);
  return (
    <div className={styles.card}>
      <section className={styles.cardRow}>
        <H className={styles.rowTitle}>
          <L lang={lang} k="problem" />
        </H>
        <p className={styles.rowText} lang={htmlLang(lang)}>
          {problem ?? t(lang, "notSaid")}
        </p>
      </section>
      <section className={styles.cardRow}>
        <H className={styles.rowTitle}>
          <L lang={lang} k="medicines" />
        </H>
        {plan.medicines.length === 0 ? (
          <p className={styles.rowText}>{t(lang, "noMedicines")}</p>
        ) : (
          <ul className={styles.meds}>
            {plan.medicines.map((m) => (
              <MedicineRow key={m.id} m={m} lang={lang} course={course} />
            ))}
          </ul>
        )}
      </section>
      <section className={styles.cardRow}>
        <H className={styles.rowTitle}>
          <L lang={lang} k="nextStep" />
        </H>
        <p className={styles.rowText} lang={htmlLang(lang)}>
          {next ?? t(lang, "notSaid")}
        </p>
      </section>
    </div>
  );
}
