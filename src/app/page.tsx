import { ClientApp } from "@/components/ClientApp";
import { KeyStatus } from "@/components/KeyStatus";
import styles from "./stage.module.css";

/**
 * On a phone the app fills the screen. On a laptop it sits inside a phone frame
 * with a short guide beside it, because the product is meant for a phone.
 */
export default function Page() {
  return (
    <div className={styles.stage}>
      <aside className={styles.about} aria-label="About this prototype">
        <p className={styles.kicker}>Prototype · India Runs on Voice</p>
        <h1 className={styles.title}>Voice Health Card</h1>
        <p className={styles.lead}>
          At the end of a visit, the doctor speaks for 20 seconds into the patient&apos;s phone. The patient
          hears the plan back in their own language and confirms it by voice. At the next visit, any doctor
          can read a one-screen summary.
        </p>
        <h2 className={styles.subhead}>Try it</h2>
        <ol className={styles.steps}>
          <li>Pick a language. Everything after that is spoken in it.</li>
          <li>Press the big green button and speak, or play the sample consultation.</li>
          <li>Listen to the read-back. Say or tap yes to save it.</li>
          <li>Open Today&apos;s medicines for reminders, or Past visits.</li>
        </ol>
        <KeyStatus />
        <p className={styles.note}>
          Built for a phone; shown here in a phone frame. Health data stays in this browser. The app only
          repeats what was said and never gives medical advice. Translations are machine-generated and
          not yet checked by native speakers.
        </p>
      </aside>
      <div className={styles.device}>
        <div className={styles.screen}>
          <ClientApp />
        </div>
      </div>
    </div>
  );
}
