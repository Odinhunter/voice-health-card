import { useEffect, useState } from "react";
import { t } from "@/i18n";
import { firstName } from "@/components/people/PersonSwitch";
import { formatDate, gist } from "@/lib/format";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Person } from "@/lib/people";
import { isDoctorSaid } from "@/lib/plan";
import type { Visit } from "@/lib/types";
import styles from "../app.module.css";
import { Icon, L, SourceDot } from "../ui";
import { PlanCard } from "./PlanCard";

export function SummaryView({
  lang,
  visit,
  person,
  justSaved,
  now,
  onPlayRecording,
  onToday,
  onHome,
}: {
  lang: LanguageCode;
  visit: Visit;
  person: Person | null;
  justSaved: boolean;
  now: number;
  onPlayRecording: (() => void) | null;
  onToday: () => void;
  onHome: () => void;
}) {
  const doctor = isDoctorSaid(visit.plan.speaker);
  const hasPhoto = !!(visit.photo || visit.photoUrl);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);

  // Release the photo's temporary URL when leaving the screen.
  useEffect(
    () => () => {
      if (photoSrc?.startsWith("blob:")) URL.revokeObjectURL(photoSrc);
    },
    [photoSrc],
  );

  const togglePhoto = () => {
    if (photoSrc) return setPhotoSrc(null);
    if (visit.photo && visit.photoType) setPhotoSrc(URL.createObjectURL(new Blob([visit.photo], { type: visit.photoType })));
    else if (visit.photoUrl) setPhotoSrc(visit.photoUrl);
  };

  return (
    <>
      <div className={styles.body}>
        {justSaved && (
          <div className={styles.saved} role="status">
            <svg className={styles.savedCheck} viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-16" />
            </svg>
            <L lang={lang} k="saved" big />
          </div>
        )}
        <p className={styles.meta} lang={htmlLang(lang)}>
          {person && (
            <>
              <span className={styles.metaStrong}>{t(lang, "forPerson", { name: firstName(person.name) })}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className={styles.metaItem}>
            <SourceDot doctor={doctor} />
            {t(lang, doctor ? "doctorSaid" : "patientSaid")}
          </span>
          <span aria-hidden="true">·</span>
          <span className={styles.metaItem}>{formatDate(visit.createdAt, lang)}</span>
          {visit.sample && (
            <>
              <span aria-hidden="true">·</span>
              <span className={styles.metaItem}>{t(lang, "sampleMode")}</span>
            </>
          )}
        </p>
        <p className={styles.gist} lang={htmlLang(lang)}>
          {gist(visit.plan, lang)}
        </p>
        <PlanCard plan={visit.plan} lang={lang} course={{ startedAt: visit.createdAt, now }} />
        <div className={styles.key} lang={htmlLang(lang)}>
          <span className={styles.keyItem}>
            <SourceDot doctor /> {t(lang, "doctorSaid")}
          </span>
          <span className={styles.keyItem}>
            <SourceDot doctor={false} /> {t(lang, "patientSaid")}
          </span>
        </div>
        {(hasPhoto || onPlayRecording) && (
          <div className={styles.inlineActions}>
            {hasPhoto && (
              <button type="button" className={styles.pillBtn} onClick={togglePhoto} aria-expanded={!!photoSrc}>
                <Icon name="camera" size={20} />
                {t(lang, "showPrescription")}
              </button>
            )}
            {onPlayRecording && (
              <button type="button" className={styles.pillBtn} onClick={onPlayRecording}>
                <Icon name="play" size={20} />
                {t(lang, "playRecording")}
              </button>
            )}
          </div>
        )}
        {photoSrc && (
          <figure className={styles.paper}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local photo from this device; next/image adds an inline style the CSP blocks */}
            <img className={styles.paperImg} src={photoSrc} alt={t(lang, "showPrescription")} />
          </figure>
        )}
      </div>
      <div className={styles.footer}>
        <button type="button" className={styles.primaryBtn} onClick={onToday}>
          <Icon name="pill" />
          <L lang={lang} k="todayMedicines" />
        </button>
        {justSaved && (
          <button type="button" className={styles.ghostBtn} onClick={onHome}>
            <L lang={lang} k="home" />
          </button>
        )}
      </div>
    </>
  );
}
