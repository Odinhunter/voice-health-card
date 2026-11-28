import type { ReactNode } from "react";
import { caption, t, type StringKey } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import styles from "./app.module.css";

/** A label in the patient's language with a small English caption underneath. */
export function L({
  lang,
  k,
  vars,
  big = false,
}: {
  lang: LanguageCode;
  k: StringKey;
  vars?: Record<string, string | number>;
  big?: boolean;
}) {
  return (
    <span className={styles.label}>
      <span className={big ? styles.nativeBig : styles.native} lang={lang.slice(0, 2)}>
        {t(lang, k, vars)}
      </span>
      {lang !== "en-IN" && <span className={styles.caption}>{caption(k, vars)}</span>}
    </span>
  );
}

/** Solid dot: the doctor said it. Hollow dot: the patient (or someone else) said it. */
export function SourceDot({ doctor }: { doctor: boolean }) {
  return <span className={doctor ? styles.dotSolid : styles.dotHollow} aria-hidden="true" />;
}

export function CheckTag({ lang }: { lang: LanguageCode }) {
  return (
    <span className={styles.checkTag}>
      <span lang={lang.slice(0, 2)}>{t(lang, "pleaseCheck")}</span>
    </span>
  );
}

const PATHS: Record<string, ReactNode> = {
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 10v4h4l5 4V6L8 10H4z" />
      <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  back: <path d="M15 5l-7 7 7 7" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  sunset: (
    <>
      <path d="M4 18h16M7 18a5 5 0 0 1 10 0" />
      <path d="M12 6v3M5.6 10.6l1.4 1.4M18.4 10.6L17 12" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  pill: (
    <>
      <path d="M10.5 3.5a5 5 0 0 1 7.07 7.07l-7 7a5 5 0 0 1-7.07-7.07z" />
      <path d="M7 10l7 7" />
    </>
  ),
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  doctor: (
    <>
      <path d="M6 3v6a4 4 0 0 0 8 0V3" />
      <path d="M10 13v3a4 4 0 0 0 8 0v-2" />
      <circle cx="18" cy="12" r="2" />
    </>
  ),
  play: <path d="M8 5v14l11-7z" />,
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

export const TIMING_ICON = { morning: "sun", afternoon: "sun", evening: "sunset", night: "moon" } as const;
