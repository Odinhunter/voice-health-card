"use client";

import { useState, type ChangeEvent } from "react";
import { t } from "@/i18n";
import { importRecords, type ImportResult } from "@/lib/client/records-io";
import type { LanguageCode } from "@/lib/languages";
import styles from "./app.module.css";

/** Picks a Parchi records PDF and adds it to this phone. */
export function ImportRecordsButton({
  lang,
  className,
  label,
  onImported,
  onMessage,
}: {
  lang: LanguageCode;
  className: string;
  label: string;
  onImported: (result: Extract<ImportResult, { ok: true }>) => void;
  onMessage: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const onChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;
    setBusy(true);
    try {
      const result = await importRecords(file);
      if (result.ok) {
        onMessage(t(lang, "records.imported", { people: result.people, visits: result.visits }));
        onImported(result);
      } else onMessage(t(lang, result.reason === "tooBig" ? "records.tooBig" : "records.notRecords"));
    } catch {
      onMessage(t(lang, "records.notRecords"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <label className={`${className} ${styles.fileBtn}`} aria-busy={busy}>
      <input type="file" accept="application/pdf,.pdf" className={styles.srOnly} onChange={(e) => void onChange(e)} disabled={busy} />
      {label}
    </label>
  );
}
