import { useState } from "react";
import { t } from "@/i18n";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";
import styles from "../app.module.css";

export function LanguageView({
  current,
  onPick,
  onClearData,
}: {
  current: LanguageCode | null;
  onPick: (code: LanguageCode) => void;
  onClearData?: () => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <div className={styles.body}>
      {/* Shown in every language at once, since we don't know the patient's yet. */}
      <h2 className={styles.gist}>
        <span lang="hi">{t("hi-IN", "chooseLanguage")}</span> · {t("en-IN", "chooseLanguage")}
      </h2>
      <ul className={styles.langGrid}>
        {LANGUAGES.map((l) => (
          <li key={l.code}>
            <button
              type="button"
              className={current === l.code ? styles.langBtnActive : styles.langBtn}
              onClick={() => onPick(l.code)}
              aria-pressed={current === l.code}
            >
              <span lang={l.code.slice(0, 2)}>{l.native}</span>
              <span className={styles.langEnglish}>{l.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {onClearData && (
        <button
          type="button"
          className={styles.dangerBtn}
          onClick={() => (confirmClear ? onClearData() : setConfirmClear(true))}
        >
          {confirmClear ? "Tap again to delete all visits on this device" : "Delete all data on this device"}
        </button>
      )}
    </div>
  );
}
