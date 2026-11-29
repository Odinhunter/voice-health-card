import Link from "next/link";
import { isSarvamConfigured } from "@/lib/server/config";
import styles from "./phone.module.css";

/**
 * Onboarding and the app are made for a phone. On a phone they fill the
 * screen; on a laptop they sit in a phone frame with a short guide beside it.
 */
export default function PhoneLayout({ children }: { children: React.ReactNode }) {
  const live = isSarvamConfigured();
  return (
    <div className={styles.stage}>
      <aside className={styles.about} aria-label="About this prototype">
        <Link href="/" className={styles.back}>
          ← Voice Health Card
        </Link>
        <h2 className={styles.title}>Try it like a patient would</h2>
        <ol className={styles.steps}>
          <li>Set up a family, or tap “Try with a sample family”.</li>
          <li>Pick who the visit is for, then press Speak.</li>
          <li>Listen to the read-back in that person’s language, and say yes.</li>
          <li>Open Medicines for reminders, or Doctor card for the next doctor.</li>
        </ol>
        <p className={live ? styles.live : styles.sample} role="status">
          {live
            ? "Live mode: a Sarvam key is set, so the microphone uses real speech recognition."
            : "Sample mode: no API key is set. Speak plays a recorded sample consultation. Add a key in .env to speak live."}
        </p>
        <p className={styles.note}>
          Built for a phone; shown here in a frame. Family details and visits stay in this browser. The app only
          repeats what was said and never gives medical advice. Translations are machine-made and not yet checked by
          native speakers.
        </p>
      </aside>
      <div className={styles.device}>
        <div className={styles.screen}>{children}</div>
      </div>
    </div>
  );
}
