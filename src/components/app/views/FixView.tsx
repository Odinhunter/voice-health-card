import { t } from "@/i18n";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import { SAMPLE_REPLY_ENGLISH, SAMPLE_REPLY_TEXT } from "@/lib/sample";
import styles from "../app.module.css";
import { Icon, L } from "../ui";

/**
 * After "No": ask what to change, then listen. In sample mode (no key) a
 * clearly labelled recorded reply shows how a correction works.
 */
export function FixView({
  lang,
  sample,
  onSpeak,
  onSimulate,
}: {
  lang: LanguageCode;
  sample: boolean;
  onSpeak: () => void;
  onSimulate: () => void;
}) {
  return (
    <>
      <div className={styles.body}>
        <h1 className={styles.screenTitle}>
          <L lang={lang} k="whatToChange" big />
        </h1>
        {sample ? (
          <>
            <p className={styles.note} lang={htmlLang(lang)}>
              {t(lang, "fixNeedsKey")}
            </p>
            {/* The recorded reply is Hindi; anyone else reads its English meaning, never both. */}
            <blockquote className={styles.quote}>
              {lang === "hi-IN" ? <span lang="hi">“{SAMPLE_REPLY_TEXT}”</span> : <span lang="en">“{SAMPLE_REPLY_ENGLISH}”</span>}
            </blockquote>
          </>
        ) : (
          <div className={styles.micArea}>
            <span className={styles.micWrap}>
              <span className={styles.micHalo} aria-hidden="true" />
              <button type="button" className={styles.mic} onClick={onSpeak}>
                <Icon name="mic" size={56} />
                <span className={styles.micLabel}>{t(lang, "speakNow")}</span>
              </button>
            </span>
          </div>
        )}
      </div>
      {sample && (
        <div className={styles.footer}>
          <button type="button" className={styles.primaryBtn} onClick={onSimulate}>
            <Icon name="play" />
            <L lang={lang} k="simulatedReply" />
          </button>
        </div>
      )}
    </>
  );
}
