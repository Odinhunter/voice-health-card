import { useEffect, useState } from "react";
import { t } from "@/i18n";
import type { StringKey } from "@/i18n";
import { formatClock } from "@/lib/format";
import type { LanguageCode } from "@/lib/languages";
import styles from "../app.module.css";
import { L } from "../ui";

const BAR_COUNT = 9;

/** Live microphone levels drawn as bars. Class names only, no inline styles (strict CSP). */
function Bars({ level }: { level: number | null }) {
  if (level === null) {
    return (
      <div className={`${styles.bars} ${styles.barsAuto}`} aria-hidden="true">
        {Array.from({ length: BAR_COUNT }, (_, i) => (
          <span key={i} className={styles.bar} />
        ))}
      </div>
    );
  }
  // Louder speech lights more bars from the middle outwards.
  const lit = Math.min(BAR_COUNT, Math.round(Math.sqrt(level) * 3 * BAR_COUNT));
  const mid = Math.floor(BAR_COUNT / 2);
  return (
    <div className={styles.bars} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }, (_, i) => {
        const distance = Math.abs(i - mid);
        const cls = distance * 2 < lit - 2 ? styles.barOn : distance * 2 < lit ? styles.barMid : styles.bar;
        return <span key={i} className={cls} />;
      })}
    </div>
  );
}

export function ListeningView({
  lang,
  level,
  elapsed,
  maxSec,
  instruction,
  onDone,
}: {
  lang: LanguageCode;
  level: number;
  elapsed: number;
  maxSec: number;
  instruction: StringKey;
  onDone: () => void;
}) {
  return (
    <div className={styles.body}>
      <div className={styles.listening} role="status" aria-live="polite">
        <L lang={lang} k="listening" big />
        <Bars level={level} />
        <div className={styles.timer}>{formatClock(elapsed)}</div>
        <progress className={styles.progress} max={maxSec} value={Math.min(elapsed, maxSec)} />
        <p className={styles.instruction}>{t(lang, instruction)}</p>
        <button type="button" className={styles.doneBtn} onClick={onDone}>
          <L lang={lang} k="done" big />
        </button>
      </div>
    </div>
  );
}

/** Plays the sample doctor recording while showing the listening screen. */
export function SampleListeningView({ lang, onSkip }: { lang: LanguageCode; onSkip: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => setElapsed((Date.now() - started) / 1000), 250);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className={styles.body}>
      <div className={styles.listening} role="status" aria-live="polite">
        <L lang={lang} k="playingSample" big />
        <Bars level={null} />
        <div className={styles.timer}>{formatClock(elapsed)}</div>
        <p className={styles.instruction}>{t(lang, "listeningSteps")}</p>
        <button type="button" className={styles.doneBtn} onClick={onSkip}>
          <L lang={lang} k="done" big />
        </button>
      </div>
    </div>
  );
}
