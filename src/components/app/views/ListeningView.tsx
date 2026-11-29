import { useEffect, useRef, useState } from "react";
import { t, type StringKey } from "@/i18n";
import { firstName } from "@/components/people/PersonSwitch";
import { formatClock } from "@/lib/format";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Person } from "@/lib/people";
import styles from "../app.module.css";
import { Icon, L } from "../ui";

/**
 * Three rings that breathe with the voice. The level reaches the CSS through
 * a custom property set on the element (CSSOM, allowed by the strict CSP), and
 * only transform and opacity animate, so cheap phones keep up.
 * With no level (the sample plays a recording) the rings breathe on their own.
 */
function Rings({ level }: { level: number | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const smooth = useRef(0);
  useEffect(() => {
    if (level === null || !ref.current) return;
    // Quiet speech should still move the rings; loud speech should not explode them.
    const target = Math.min(1, Math.sqrt(level) * 2.4);
    smooth.current = smooth.current * 0.4 + target * 0.6;
    ref.current.style.setProperty("--level", smooth.current.toFixed(3));
  }, [level]);
  return (
    <div ref={ref} className={level === null ? styles.ringsAuto : styles.rings} aria-hidden="true">
      <span className={styles.ring3} />
      <span className={styles.ring2} />
      <span className={styles.ring1} />
      <span className={styles.ringCore}>
        <Icon name="mic" size={44} />
      </span>
    </div>
  );
}

/** Time used out of the limit, as a bar that grows with transform only. */
function TimeBar({ elapsed, maxSec }: { elapsed: number; maxSec: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.style.setProperty("--done", String(Math.min(1, elapsed / maxSec)));
  }, [elapsed, maxSec]);
  return (
    <div ref={ref} className={styles.timeBar} role="progressbar" aria-valuemin={0} aria-valuemax={maxSec} aria-valuenow={Math.round(elapsed)}>
      <span className={styles.timeFill} />
    </div>
  );
}

function Stage({
  lang,
  person,
  heading,
  level,
  elapsed,
  maxSec,
  instruction,
  onDone,
}: {
  lang: LanguageCode;
  person: Person | null;
  heading: StringKey;
  level: number | null;
  elapsed: number;
  maxSec: number | null;
  instruction: StringKey;
  onDone: () => void;
}) {
  return (
    <>
      <div className={styles.stage}>
        {person && <p className={styles.stageFor}>{t(lang, "forPerson", { name: firstName(person.name) })}</p>}
        {/* Announced once; the clock below is hidden from screen readers so it is not read every second. */}
        <div role="status" aria-live="polite" className={styles.stageHeading}>
          <L lang={lang} k={heading} big />
        </div>
        <Rings level={level} />
        <p className={styles.timer} aria-hidden="true">
          {formatClock(elapsed)}
          {maxSec !== null && <span className={styles.timerMax}> / {formatClock(maxSec)}</span>}
        </p>
        {maxSec !== null && <TimeBar elapsed={elapsed} maxSec={maxSec} />}
        <p className={styles.instruction} lang={htmlLang(lang)}>
          {t(lang, instruction)}
        </p>
      </div>
      <div className={styles.footer}>
        <button type="button" className={styles.doneBtn} onClick={onDone}>
          <Icon name="check" size={26} />
          <L lang={lang} k="done" big />
        </button>
      </div>
    </>
  );
}

export function ListeningView({
  lang,
  person,
  level,
  elapsed,
  maxSec,
  instruction,
  onDone,
}: {
  lang: LanguageCode;
  person: Person | null;
  level: number;
  elapsed: number;
  maxSec: number;
  instruction: StringKey;
  onDone: () => void;
}) {
  return (
    <Stage
      lang={lang}
      person={person}
      heading="listening"
      level={level}
      elapsed={elapsed}
      maxSec={maxSec}
      instruction={instruction}
      onDone={onDone}
    />
  );
}

/** Plays the sample doctor recording while showing the listening screen. */
export function SampleListeningView({ lang, person, onSkip }: { lang: LanguageCode; person: Person | null; onSkip: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => setElapsed((Date.now() - started) / 1000), 250);
    return () => window.clearInterval(id);
  }, []);
  return (
    <Stage
      lang={lang}
      person={person}
      heading="playingSample"
      level={null}
      elapsed={elapsed}
      maxSec={null}
      instruction="listeningSteps"
      onDone={onSkip}
    />
  );
}
