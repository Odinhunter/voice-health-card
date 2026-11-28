import { useEffect, useState } from "react";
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
  const hasPhoto = !!(visit.photo || visit.photoUrl);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);

  // Release the photo's temporary URL when leaving the screen.
  useEffect(() => () => {
    if (photoSrc?.startsWith("blob:")) URL.revokeObjectURL(photoSrc);
  }, [photoSrc]);

  const togglePhoto = () => {
    if (photoSrc) return setPhotoSrc(null);
    if (visit.photo && visit.photoType) setPhotoSrc(URL.createObjectURL(new Blob([visit.photo], { type: visit.photoType })));
    else if (visit.photoUrl) setPhotoSrc(visit.photoUrl);
  };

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
      {photoSrc && (
        // eslint-disable-next-line @next/next/no-img-element -- local photo from this device
        <img className={styles.photoPreview} src={photoSrc} alt={t("en-IN", "showPrescription")} />
      )}
      <div className={styles.footer}>
        {hasPhoto && (
          <button type="button" className={styles.secondaryBtn} onClick={togglePhoto} aria-expanded={!!photoSrc}>
            <Icon name="camera" />
            <L lang={lang} k="showPrescription" />
          </button>
        )}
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
