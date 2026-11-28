import { t } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import styles from "../app.module.css";
import { Icon, L } from "../ui";

export function HomeView({
  lang,
  live,
  notice,
  onMic,
  onSample,
  onToday,
  onHistory,
  onDoctor,
}: {
  lang: LanguageCode;
  live: boolean;
  notice: string | null;
  onMic: () => void;
  onSample: () => void;
  onToday: () => void;
  onHistory: () => void;
  onDoctor: () => void;
}) {
  return (
    <div className={styles.body}>
      {!live && <p className={styles.banner}>{t(lang, "sampleBanner")}</p>}
      {notice && <p className={styles.bannerError}>{notice}</p>}
      <div className={styles.home}>
        <button type="button" className={styles.mic} onClick={onMic} aria-describedby="mic-help">
          <Icon name="mic" size={56} />
          <L lang={lang} k="speak" big />
        </button>
        <p id="mic-help" className={styles.caption}>
          {t(lang, "pressToSpeak")}
        </p>
        <p className={styles.hint}>{t(lang, "whoIsItFor")}</p>
        <div className={styles.homeActions}>
          <button type="button" className={styles.tile} onClick={onToday}>
            <Icon name="pill" />
            <L lang={lang} k="todayMedicines" />
          </button>
          <button type="button" className={styles.tile} onClick={onHistory}>
            <Icon name="list" />
            <L lang={lang} k="pastVisits" />
          </button>
          <button type="button" className={styles.tileWide} onClick={onDoctor}>
            <Icon name="doctor" />
            <L lang={lang} k="showDoctor" />
          </button>
        </div>
        {live && (
          <button type="button" className={styles.ghostBtn} onClick={onSample}>
            {t(lang, "trySample")}
          </button>
        )}
      </div>
    </div>
  );
}
