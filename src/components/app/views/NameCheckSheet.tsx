"use client";

import { useEffect, useMemo, useRef } from "react";
import { t } from "@/i18n";
import { shownStrength, formatDate } from "@/lib/format";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Medicine } from "@/lib/plan";
import type { Visit } from "@/lib/types";
import { withBase } from "@/lib/base-path";
import styles from "../app.module.css";
import { L } from "../ui";

/**
 * Opened from "Please check" on a saved visit. Shows the unclear name next to
 * the prescription photo so the family can compare it with the paper. "Yes"
 * only records that they checked; it never changes the name, and it can be
 * undone. There is no remove here: if the name is wrong, the doctor or chemist
 * should say so, not the app.
 */
export function NameCheckSheet({
  lang,
  visit,
  medicine,
  onChecked,
  onClose,
}: {
  lang: LanguageCode;
  visit: Visit;
  medicine: Medicine;
  onChecked: (checked: boolean) => void;
  onClose: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  // The latest onClose, so the focus effect below runs only on open and close.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // Focus moves into the sheet when it opens and back to the tag when it closes;
  // Escape closes it. Not a native <dialog>: that would escape the drawn phone
  // frame on a laptop, while this stays inside the app like the discard prompt.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    sheetRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  // The photo becomes a temporary URL while the sheet is open (the same photo
  // after "yes": only one field of the visit changes), released on close.
  const { photo, photoType, photoUrl } = visit;
  const photoSrc = useMemo(() => {
    if (photo && photoType) return URL.createObjectURL(new Blob([photo], { type: photoType }));
    return photoUrl ? withBase(photoUrl) : null;
  }, [photo, photoType, photoUrl]);
  useEffect(
    () => () => {
      if (photoSrc?.startsWith("blob:")) URL.revokeObjectURL(photoSrc);
    },
    [photoSrc],
  );

  const strength = shownStrength(medicine.name, medicine.strength);
  const checked = !!medicine.checkedAt;

  return (
    <div
      className={styles.sheetScrim}
      onClick={(e) => {
        // A tap on the dimmed area outside the sheet closes it.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={sheetRef} className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="check-title">
      <div className={styles.sheetBody} lang={htmlLang(lang)}>
        <h2 id="check-title" className={styles.sheetTitle}>
          {t(lang, "checkTitle")}
        </h2>
        <p className={styles.sheetName}>
          {/* Medicine names are shown exactly as written, never translated. */}
          <span lang="en">{medicine.name}</span>
          {strength && (
            <span className={styles.medStrength} lang="en">
              {strength}
            </span>
          )}
        </p>
        {checked ? (
          <p className={styles.sheetChecked}>{t(lang, "checkedOn", { date: formatDate(medicine.checkedAt as number, lang) })}</p>
        ) : (
          <p className={styles.sheetText}>{t(lang, "checkWhy")}</p>
        )}
        {photoSrc && (
          // eslint-disable-next-line @next/next/no-img-element -- local photo from this device; next/image adds an inline style the CSP blocks
          <img className={styles.sheetPhoto} src={photoSrc} alt={t(lang, "showPrescription")} />
        )}
        <p className={styles.sheetHint}>{t(lang, "checkAsk")}</p>
      </div>
      <div className={styles.sheetActions}>
        {checked ? (
          <>
            <button type="button" className={styles.primaryBtn} onClick={onClose}>
              <L lang={lang} k="close" />
            </button>
            <button type="button" className={styles.ghostBtn} onClick={() => onChecked(false)}>
              <L lang={lang} k="undo" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => {
                onChecked(true);
                onClose();
              }}
            >
              <L lang={lang} k="checkYes" />
            </button>
            <button type="button" className={styles.ghostBtn} onClick={onClose}>
              <L lang={lang} k="checkLater" />
            </button>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
