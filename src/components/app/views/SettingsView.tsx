import { useState } from "react";
import { t } from "@/i18n";
import { Avatar } from "@/components/people/Avatar";
import { LANGUAGES, htmlLang, languageInfo, type LanguageCode } from "@/lib/languages";
import { personTone, type Person } from "@/lib/people";
import styles from "../app.module.css";
import { both, Icon } from "../ui";

/** Screen language, the family, and removing data. */
export function SettingsView({
  lang,
  people,
  sampleFamily,
  onLanguage,
  onEditPerson,
  onAddPerson,
  onDropSample,
  onClearEverything,
}: {
  lang: LanguageCode;
  people: Person[];
  sampleFamily: boolean;
  onLanguage: (code: LanguageCode) => void;
  onEditPerson: (id: string) => void;
  onAddPerson: () => void;
  onDropSample: () => void;
  onClearEverything: () => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <div className={styles.body}>
      <section aria-labelledby="set-family">
        <h2 id="set-family" className={styles.sectionHead}>
          {t(lang, "family")}
        </h2>
        <ul className={styles.group}>
          {people.map((p) => (
            <li key={p.id}>
              <button type="button" className={styles.listItem} onClick={() => onEditPerson(p.id)}>
                <Avatar name={p.name} tone={personTone(people, p.id)} />
                <span className={styles.listText}>
                  <span className={styles.listTitle}>{p.name}</span>
                  <span className={styles.listSub}>
                    {t(lang, `relation.${p.relation}`)} · <span lang={htmlLang(p.language)}>{languageInfo(p.language).native}</span>
                  </span>
                </span>
                <Icon name="chevron" className={styles.chev} />
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={styles.listItem} onClick={onAddPerson}>
              <span className={styles.addCircle} aria-hidden="true">
                <Icon name="plus" size={22} />
              </span>
              <span className={styles.listTitleBrand}>{t(lang, "addPerson")}</span>
            </button>
          </li>
        </ul>
      </section>

      <section aria-labelledby="set-lang">
        <h2 id="set-lang" className={styles.sectionHead}>
          {t(lang, "appLanguage")}
        </h2>
        <div className={styles.langChips}>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              className={lang === l.code ? styles.langChipOn : styles.langChip}
              aria-pressed={lang === l.code}
              onClick={() => onLanguage(l.code)}
            >
              <span lang={l.html}>{l.native}</span>
            </button>
          ))}
        </div>
      </section>

      <section className={styles.dangerZone}>
        {sampleFamily && (
          <button type="button" className={styles.secondaryBtn} onClick={onDropSample} aria-label={both(lang, "removeSampleFamily")}>
            {t(lang, "removeSampleFamily")}
          </button>
        )}
        <button
          type="button"
          className={styles.dangerBtn}
          onClick={() => (confirmClear ? onClearEverything() : setConfirmClear(true))}
        >
          {confirmClear ? "Tap again to delete everything on this phone" : t(lang, "clearData")}
        </button>
        <p className={styles.footNote}>
          Translations are machine-made and not yet checked by native speakers.
        </p>
      </section>
    </div>
  );
}
