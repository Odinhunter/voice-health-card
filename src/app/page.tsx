import { KeyStatus } from "@/components/KeyStatus";
import styles from "./home.module.css";

// Placeholder home screen for the project skeleton. The real home screen
// (language choice, the big microphone button, Today and Doctor views) is
// built in the next stage.
export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Voice Health Card</h1>
      <button type="button" className={styles.mic} disabled aria-describedby="mic-caption">
        <span aria-hidden="true">🎤</span>
      </button>
      <p id="mic-caption" className={styles.caption}>
        Press and speak · 20 seconds (coming in the next build stage)
      </p>
      <KeyStatus />
    </main>
  );
}
