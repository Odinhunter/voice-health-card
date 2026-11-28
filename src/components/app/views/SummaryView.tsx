import { t } from "@/i18n";
import { formatDate, gist } from "@/lib/format";
import type { LanguageCode } from "@/lib/languages";
import { isDoctorSaid } from "@/lib/plan";
import type { Visit } from "@/lib/types";
import styles from "../app.module.css";
import { Icon, L, SourceDot } from "../ui";
import { PlanCard } from "./PlanCard";

export function SummaryView({
  lang,
  visit,
  justSaved,
  now,
  onPlayRecording,
  onToday,
}: {
  lang: LanguageCode;
  visit: Visit;
  justSaved: boolean;
  now: number;
  onPlayRecording: (() => void) | null;
  onToday: () => void;
}) {
  const doctor = isDoctorSaid(visit.plan.speaker);
  return (
    <div className={styles.body}>
      {justSaved && (
        <div className={styles.saved} role="status">
          <Icon name="check" size={28} />
          <L lang={lang} k="saved" big />
        </div>
      )}
      <p className={styles.meta}>
        <SourceDot doctor={doctor} />
        {t(lang, doctor ? "doctorSaid" : "patientSaid")} · {formatDate(visit.createdAt, lang)}
        {visit.sample && <> · {t(lang, "sampleMode")}</>}
      </p>
      <p className={styles.gist}>{gist(visit.plan, lang)}</p>
      <PlanCard plan={visit.plan} lang={lang} course={{ startedAt: visit.createdAt, now }} />
      <div className={styles.key}>
        <span className={styles.keyItem}>
          <SourceDot doctor /> {t(lang, "doctorSaid")}
        </span>
        <span className={styles.keyItem}>
          <SourceDot doctor={false} /> {t(lang, "patientSaid")}
        </span>
      </div>
      <div className={styles.footer}>
        {onPlayRecording && (
          <button type="button" className={styles.secondaryBtn} onClick={onPlayRecording}>
            <Icon name="play" />
            <L lang={lang} k="playRecording" />
          </button>
        )}
        <button type="button" className={styles.primaryBtn} onClick={onToday}>
          <Icon name="pill" />
          <L lang={lang} k="todayMedicines" />
        </button>
      </div>
    </div>
  );
}
