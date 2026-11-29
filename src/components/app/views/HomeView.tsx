import { t } from "@/i18n";
import { PersonSwitch, firstName } from "@/components/people/PersonSwitch";
import { formatTime } from "@/lib/format";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Person } from "@/lib/people";
import { nextDose, type Dose } from "@/lib/schedule";
import type { DoseTaken, MealTimes, Visit } from "@/lib/types";
import styles from "../app.module.css";
import { both, CheckTag, Icon, TimeTile } from "../ui";

/**
 * Who the visit is for, what to take next, and the big Speak button. The
 * phone holder picks a person, then hands the phone to the doctor.
 */
export function HomeView({
  lang,
  people,
  active,
  live,
  sampleMode,
  notice,
  visits,
  taken,
  meals,
  now,
  onPick,
  onAdd,
  onMic,
  onSample,
  onToday,
  onTaken,
  onSettings,
}: {
  lang: LanguageCode;
  people: Person[];
  active: Person | null;
  live: boolean;
  /** Known to be without a key: shows the small sample-mode pill. */
  sampleMode: boolean;
  notice: string | null;
  visits: Visit[];
  taken: DoseTaken[];
  meals: MealTimes;
  now: number;
  onPick: (id: string) => void;
  onAdd: () => void;
  onMic: () => void;
  onSample: () => void;
  onToday: () => void;
  onTaken: (dose: Dose) => void;
  onSettings: () => void;
}) {
  const owner = people.find((p) => p.relation === "self") ?? people[0];
  const theirs = active ? visits.filter((v) => v.personId === active.id) : [];
  const next = nextDose(theirs, taken, now, meals);
  const patientLang = active?.language ?? lang;

  return (
    <div className={styles.body}>
      <div className={styles.homeTop}>
        <h1 className={styles.greeting}>{t(lang, "greeting", { name: owner ? firstName(owner.name) : "" })}</h1>
        <button type="button" className={styles.iconBtn} onClick={onSettings} aria-label={both(lang, "settingsTitle")}>
          <Icon name="settings" />
        </button>
      </div>

      {sampleMode && (
        <p className={styles.samplePill} title={t(lang, "sampleBanner")}>
          {t(lang, "sampleShort")}
        </p>
      )}

      <section className={styles.homeSection} aria-labelledby="who-for">
        <h2 id="who-for" className={styles.sectionLabel}>
          {t(lang, "whoIsThisFor")}
        </h2>
        <PersonSwitch
          lang={lang}
          people={people}
          active={active}
          onPick={onPick}
          onAdd={onAdd}
          large
          label={t(lang, "whoIsThisFor")}
        />
      </section>

      {notice && (
        <p className={styles.noticeError} role="alert">
          {notice}
        </p>
      )}

      {next && (
        <section className={styles.nextCard} aria-labelledby="home-next">
          <button type="button" className={styles.nextOpen} onClick={onToday}>
            <span className={styles.nextIcon} aria-hidden="true">
              <TimeTile timing={next.dose.timing} size="lg" />
            </span>
            <span className={styles.nextText}>
              <span id="home-next" className={styles.nextName} lang="en">
                {next.dose.medicine.name}{" "}
                {next.dose.medicine.strength && <span className={styles.nowrap}>{next.dose.medicine.strength}</span>}
              </span>
              <span className={styles.nextLabel} lang={htmlLang(patientLang)}>
                {t(patientLang, "nextDose")} · {next.tomorrow ? `${t(patientLang, "tomorrow")} · ` : ""}
                {formatTime(next.dose.at, patientLang)}
              </span>
              {next.dose.medicine.nameStatus === "unclear" && (
                <span className={styles.nextFlag}>
                  <CheckTag lang={patientLang} />
                </span>
              )}
            </span>
          </button>
          {!next.tomorrow && (
            <button type="button" className={styles.takeBtn} onClick={() => onTaken(next.dose)}>
              <span className={styles.takeLabel}>
                {t(lang, "taken")}
                {patientLang !== lang && (
                  <span className={styles.takeCaption} lang={htmlLang(patientLang)}>
                    {t(patientLang, "taken")}
                  </span>
                )}
              </span>
            </button>
          )}
        </section>
      )}

      <div className={styles.micArea}>
        <span className={styles.micWrap}>
          <span className={styles.micHalo} aria-hidden="true" />
          <button type="button" className={styles.mic} onClick={onMic} aria-describedby="mic-help">
            <Icon name="mic" size={56} />
            <span className={styles.micLabel}>{t(lang, "speak")}</span>
            {patientLang !== lang && (
              <span className={styles.micCaption} lang={htmlLang(patientLang)}>
                {t(patientLang, "speak")}
              </span>
            )}
          </button>
        </span>
        <p id="mic-help" className={styles.micHelp}>
          <strong>{t(lang, "handToDoctor")}</strong>
          {active && <span>{t(lang, "forPerson", { name: firstName(active.name) })}</span>}
        </p>
        {live && (
          <button type="button" className={styles.linkBtn} onClick={onSample} aria-label={both(lang, "trySample")}>
            {t(lang, "trySample")}
          </button>
        )}
      </div>
    </div>
  );
}
