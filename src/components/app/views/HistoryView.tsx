import { t } from "@/i18n";
import { formatDate, gist } from "@/lib/format";
import type { LanguageCode } from "@/lib/languages";
import { isDoctorSaid } from "@/lib/plan";
import type { Visit } from "@/lib/types";
import styles from "../app.module.css";
import { L, SourceDot } from "../ui";

export function HistoryView({ lang, visits, onOpen }: { lang: LanguageCode; visits: Visit[]; onOpen: (id: string) => void }) {
  return (
    <div className={styles.body}>
      <h2 className={styles.sectionTitle}>
        <L lang={lang} k="pastVisits" />
      </h2>
      {visits.length === 0 ? (
        <p className={styles.empty}>{t(lang, "noVisits")}</p>
      ) : (
        <ul className={styles.list}>
          {visits.map((v) => (
            <li key={v.id}>
              <button type="button" className={styles.listItem} onClick={() => onOpen(v.id)}>
                <span className={styles.meta}>
                  <SourceDot doctor={isDoctorSaid(v.plan.speaker)} />
                  {formatDate(v.createdAt, lang)}
                  {v.sample && <> · {t(lang, "sampleMode")}</>}
                </span>
                <span className={styles.native}>{gist(v.plan, lang) || t(lang, "noMedicines")}</span>
                <span className={styles.caption} lang="en">
                  {v.plan.medicines.map((m) => m.name).join(", ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
