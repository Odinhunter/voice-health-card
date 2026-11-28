import { t } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import { isDoctorSaid } from "@/lib/plan";
import type { Draft } from "@/lib/types";
import styles from "../app.module.css";
import { Icon, L, SourceDot } from "../ui";
import { PlanCard } from "./PlanCard";

/** The read-back: the most important step. Nothing is saved until "yes". */
export function ConfirmView({
  lang,
  draft,
  speaking,
  onHearAgain,
  onYes,
  onNo,
  onVoiceAnswer,
}: {
  lang: LanguageCode;
  draft: Draft;
  speaking: boolean;
  onHearAgain: () => void;
  onYes: () => void;
  onNo: () => void;
  /** Present in live mode: record a spoken yes, no or correction. */
  onVoiceAnswer: (() => void) | null;
}) {
  const unchecked = draft.plan.medicines.some((m) => m.nameStatus === "unverified");
  const doctor = isDoctorSaid(draft.plan.speaker);
  return (
    <>
      <div className={styles.body}>
        {draft.sample && <p className={styles.banner}>{t(lang, "sampleMode")}</p>}
        <div className={styles.headRow}>
          <L lang={lang} k="isThisRight" big />
          <button
            type="button"
            className={styles.roundBtn}
            onClick={onHearAgain}
            aria-label={t(lang, "hearAgain")}
            aria-busy={speaking}
          >
            <Icon name="speaker" size={28} />
          </button>
        </div>
        <p className={styles.meta}>
          <SourceDot doctor={doctor} />
          {t(lang, doctor ? "doctorSaid" : "patientSaid")}
          {draft.plan.forWhom !== "self" && <> · {t(lang, "forSomeone", { who: draft.plan.forWhom })}</>}
        </p>
        <PlanCard plan={draft.plan} lang={lang} />
        {unchecked && (
          <p className={styles.smallNote}>{t(lang, draft.photo || draft.sample ? "namesFromPhotoOnly" : "namesNotChecked")}</p>
        )}
      </div>
      <div className={styles.footer}>
        <button type="button" className={styles.primaryBtn} onClick={onYes}>
          <Icon name="check" size={28} />
          <L lang={lang} k="yesCorrect" big />
        </button>
        {onVoiceAnswer && (
          <button type="button" className={styles.secondaryBtn} onClick={onVoiceAnswer}>
            <Icon name="mic" />
            <L lang={lang} k="sayYesOrNo" />
          </button>
        )}
        <button type="button" className={onVoiceAnswer ? styles.ghostBtn : styles.secondaryBtn} onClick={onNo}>
          <L lang={lang} k="noFix" />
        </button>
        <p className={styles.smallNote}>{t(lang, "nothingSaved")}</p>
      </div>
    </>
  );
}
