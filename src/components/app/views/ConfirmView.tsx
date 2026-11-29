import { t } from "@/i18n";
import { Avatar } from "@/components/people/Avatar";
import { firstName } from "@/components/people/PersonSwitch";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Person } from "@/lib/people";
import type { Candidate } from "@/lib/medicine-match";
import { isDoctorSaid } from "@/lib/plan";
import type { Draft } from "@/lib/types";
import styles from "../app.module.css";
import { both, Icon, L, SourceDot } from "../ui";
import { PlanCard } from "./PlanCard";

/** The read-back: the most important step. Nothing is saved until "yes". */
export function ConfirmView({
  lang,
  draft,
  person,
  tone,
  speaking,
  onHearAgain,
  onYes,
  onNo,
  onVoiceAnswer,
  onRemove,
  onPick,
  saving,
}: {
  lang: LanguageCode;
  draft: Draft;
  person: Person | null;
  /** The person's fixed colour. */
  tone: number;
  speaking: boolean;
  onHearAgain: () => void;
  onYes: () => void;
  onNo: () => void;
  /** Present in live mode: record a spoken yes, no or correction. */
  onVoiceAnswer: (() => void) | null;
  /** Remove a medicine the doctor did not prescribe. */
  onRemove: (id: string) => void;
  /** Pick the right product when the list offered a few. */
  onPick: (id: string, c: Candidate) => void;
  /** The visit is being saved: the answers are disabled so it cannot be saved twice. */
  saving: boolean;
}) {
  const fromList = draft.plan.medicines.some((m) => m.salt || (m.candidates?.length ?? 0) > 0);
  const unchecked = draft.plan.medicines.some((m) => m.nameStatus === "unverified");
  const doctor = isDoctorSaid(draft.plan.speaker);
  return (
    <>
      <div className={styles.body}>
        <div className={styles.headRow}>
          <h1 className={styles.screenTitle}>
            <L lang={lang} k="isThisRight" big />
          </h1>
          <button
            type="button"
            className={speaking ? styles.speakBtnOn : styles.speakBtn}
            onClick={onHearAgain}
            aria-label={both(lang, "hearAgain")}
            aria-busy={speaking}
          >
            <Icon name="speaker" size={28} />
          </button>
        </div>
        <p className={styles.meta} lang={htmlLang(lang)}>
          {person && (
            <>
              <Avatar name={person.name} tone={tone} size="sm" />
              <span className={styles.metaStrong}>{t(lang, "forPerson", { name: firstName(person.name) })}</span>
            </>
          )}
          <span className={styles.metaItem}>
            <SourceDot doctor={doctor} />
            {t(lang, doctor ? "doctorSaid" : "patientSaid")}
          </span>
          {draft.sample && (
            <>
              <span className={styles.metaPill}>{t(lang, "sampleMode")}</span>
            </>
          )}
        </p>
        <PlanCard plan={draft.plan} lang={lang} onRemove={onRemove} onPick={onPick} />
        {fromList && <p className={styles.note}>{t(lang, "fromListNote")}</p>}
        {unchecked && (
          <p className={styles.note}>{t(lang, draft.photo || draft.sample ? "namesFromPhotoOnly" : "namesNotChecked")}</p>
        )}
      </div>
      <div className={styles.footer}>
        <button type="button" className={styles.primaryBtn} onClick={onYes} disabled={saving} aria-busy={saving}>
          {saving ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="check" size={28} />}
          <L lang={lang} k="yesCorrect" big />
        </button>
        {onVoiceAnswer && (
          <button type="button" className={styles.secondaryBtn} onClick={onVoiceAnswer} disabled={saving}>
            <Icon name="mic" />
            <L lang={lang} k="sayYesOrNo" />
          </button>
        )}
        <button type="button" className={onVoiceAnswer ? styles.ghostBtn : styles.secondaryBtn} onClick={onNo} disabled={saving}>
          <L lang={lang} k="noFix" />
        </button>
        <p className={styles.footNote}>{t(lang, "nothingSaved")}</p>
      </div>
    </>
  );
}
