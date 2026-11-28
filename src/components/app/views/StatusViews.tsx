import { t, type StringKey } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import styles from "../app.module.css";
import { Icon, L } from "../ui";

export function ProcessingView({ lang }: { lang: LanguageCode }) {
  return (
    <div className={styles.body}>
      <div className={styles.center} role="status" aria-live="polite">
        <div className={styles.spinner} aria-hidden="true" />
        <L lang={lang} k="understanding" big />
      </div>
    </div>
  );
}

/**
 * Ask again, never guess. Two cases: we could not hear it (quiet, noisy,
 * nothing came through), or we heard it but it was not a doctor's plan.
 */
export function RetryView({
  lang,
  attempts,
  reason,
  onRetry,
  onHome,
  onPhotoOnly,
}: {
  lang: LanguageCode;
  attempts: number;
  reason: "unheard" | "notConsultation";
  onRetry: () => void;
  onHome: () => void;
  /** After two failed tries, offer to go on with the prescription photo alone. */
  onPhotoOnly: (() => void) | null;
}) {
  return (
    <div className={styles.body}>
      <div className={styles.center} role="alert">
        <Icon name={reason === "unheard" ? "mic" : "doctor"} size={48} />
        <L lang={lang} k={reason === "unheard" ? "couldNotHear" : "notConsultation"} big />
        <p className={styles.rowText}>{t(lang, reason === "unheard" ? "holdCloser" : "notConsultationHint")}</p>
      </div>
      <div className={styles.footer}>
        <button type="button" className={styles.primaryBtn} onClick={onRetry}>
          <L lang={lang} k="tryAgain" />
        </button>
        {attempts >= 2 && onPhotoOnly && (
          <button type="button" className={styles.secondaryBtn} onClick={onPhotoOnly}>
            <Icon name="camera" />
            <L lang={lang} k="usePhotoOnly" />
          </button>
        )}
        {attempts >= 2 && (
          <button type="button" className={styles.ghostBtn} onClick={onHome}>
            <L lang={lang} k="home" />
          </button>
        )}
      </div>
    </div>
  );
}

/** Any other problem: blocked microphone, no key, limits reached, network. */
export function ProblemView({
  lang,
  message,
  canRetry,
  onRetry,
  onHome,
}: {
  lang: LanguageCode;
  message: StringKey;
  canRetry: boolean;
  onRetry: () => void;
  onHome: () => void;
}) {
  return (
    <div className={styles.body}>
      <div className={styles.center} role="alert">
        <p className={styles.gist}>{t(lang, message)}</p>
      </div>
      <div className={styles.footer}>
        {canRetry && (
          <button type="button" className={styles.primaryBtn} onClick={onRetry}>
            <L lang={lang} k="tryAgain" />
          </button>
        )}
        <button type="button" className={styles.secondaryBtn} onClick={onHome}>
          <L lang={lang} k="home" />
        </button>
      </div>
    </div>
  );
}
