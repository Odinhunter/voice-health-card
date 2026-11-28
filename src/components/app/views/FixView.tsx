import { t } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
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
    <div className={styles.body}>
      <div className={styles.home}>
        <L lang={lang} k="whatToChange" big />
        {sample ? (
          <>
            <p className={styles.banner}>{t(lang, "fixNeedsKey")}</p>
            <button type="button" className={styles.primaryBtn} onClick={onSimulate}>
              <Icon name="play" />
              <span className={styles.label}>
                <span className={styles.native}>
                  {t(lang, "simulatedReply")}: <span lang="hi">“{SAMPLE_REPLY_TEXT}”</span>
                </span>
                <span className={styles.caption}>“{SAMPLE_REPLY_ENGLISH}”</span>
              </span>
            </button>
          </>
        ) : (
          <button type="button" className={styles.mic} onClick={onSpeak}>
            <Icon name="mic" size={56} />
            <L lang={lang} k="speakNow" />
          </button>
        )}
      </div>
    </div>
  );
}
