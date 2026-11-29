import { t } from "@/i18n";
import { PersonSwitch } from "@/components/people/PersonSwitch";
import { formatDate, gist } from "@/lib/format";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Person } from "@/lib/people";
import { isDoctorSaid } from "@/lib/plan";
import type { Visit } from "@/lib/types";
import styles from "../app.module.css";
import { Icon, SourceDot } from "../ui";

export function HistoryView({
  lang,
  people,
  active,
  visits,
  onPick,
  onOpen,
}: {
  lang: LanguageCode;
  people: Person[];
  active: Person | null;
  /** This person's visits only, newest first. */
  visits: Visit[];
  onPick: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className={styles.body}>
      <PersonSwitch lang={lang} people={people} active={active} onPick={onPick} label={t(lang, "whoIsThisFor")} />
      {visits.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <Icon name="visits" size={32} />
          </span>
          <p>{t(lang, "noVisits")}</p>
        </div>
      ) : (
        <ul className={styles.group}>
          {visits.map((v) => (
            <li key={v.id}>
              <button type="button" className={styles.listItem} onClick={() => onOpen(v.id)}>
                <span className={styles.listText}>
                  <span className={styles.listMeta}>
                    <SourceDot doctor={isDoctorSaid(v.plan.speaker)} />
                    {formatDate(v.createdAt, lang)}
                    {v.sample && <> · {t(lang, "sampleMode")}</>}
                  </span>
                  <span className={styles.listTitle} lang={htmlLang(v.language)}>
                    {gist(v.plan, v.language) || t(lang, "noMedicines")}
                  </span>
                  <span className={styles.listSub} lang="en">
                    {v.plan.medicines.map((m) => m.name).join(", ")}
                  </span>
                </span>
                <Icon name="chevron" className={styles.chev} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
