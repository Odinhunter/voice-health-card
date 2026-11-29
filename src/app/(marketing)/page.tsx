import { HandoverArt } from "@/components/art/HandoverArt";
import { StartButtons } from "@/components/landing/StartButtons";
import styles from "@/components/landing/landing.module.css";

export default function LandingPage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.copy}>
          <h1 className={styles.title}>Voice Health Card</h1>
          <p className={styles.lead}>
            The doctor speaks the plan once. The patient hears it back in their own language and confirms it by voice.
            The next doctor reads it in English.
          </p>
          <StartButtons />
          <p className={styles.note}>No account, no key needed. Family details stay on the phone.</p>
        </div>
        <HandoverArt className={styles.art} />
      </section>
    </main>
  );
}
