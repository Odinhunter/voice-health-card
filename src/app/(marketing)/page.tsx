import type { Metadata } from "next";
import Link from "next/link";
import { LiquidType } from "@/components/landing/LiquidType";
import { Nav } from "@/components/landing/Nav";
import { DoctorPreview, FamilyPreview, ReadbackPreview } from "@/components/landing/Previews";
import { TrySample } from "@/components/landing/StartButtons";
import { VisitCard } from "@/components/landing/VisitCard";
import styles from "@/components/landing/landing.module.css";
import { LANGUAGES } from "@/lib/languages";

/*
 * Front page. Built with the taste skill: kind software; deal = hero collage,
 * palette from the client's own colours (the app's teal), type Instrument Sans
 * for headings over Noto Sans, moment liquid-type in the statement section,
 * nav plain bar (one page, four links), footer dark, close type, rhythm space,
 * buttons tonal, mark initial.
 */

export const metadata: Metadata = {
  title: "Voice Health Card · voice health records for Indian families",
  description:
    "The doctor speaks the plan into your phone. You hear it back in your own language and confirm it. The next doctor reads it in English.",
  other: { "page-type": "software", "site-kind": "software" },
};

const FAQ = [
  {
    q: "Where is my family's information kept?",
    a: "On your phone, in the browser. There is no account and no server database. In live mode, speech and prescription photos pass through our server to Sarvam to be turned into text; our server keeps none of it.",
  },
  {
    q: "Does it give medical advice?",
    a: "No. It only repeats what the doctor said, and marks anything unclear for you to check with the doctor or the chemist.",
  },
  {
    q: "Can I see it working without setting anything up?",
    a: "Yes. The sample family opens the app with a made-up family, a saved visit and a recorded consultation in Hindi. No key or account is needed.",
  },
  {
    q: "Are the translations checked?",
    a: "Not yet. The screen text in each language was made by machine and still needs review by native speakers.",
  },
];

export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <section className={styles.hero} aria-labelledby="hero-h">
          <div className={`wrap ${styles.wrap}`}>
            <div className={styles.heroGrid}>
              <div className={styles.heroText}>
                <h1 id="hero-h" className={styles.h1}>
                  Voice health card for Indian families
                </h1>
                <p className={styles.lead}>
                  The doctor speaks the plan into your phone. You hear it back in your own language and say yes. The
                  next doctor reads it in English.
                </p>
                <div className={styles.btnRow}>
                  <TrySample secondary />
                </div>
                <p className={styles.proof}>Seven languages, from Hindi to Odia. No account and no password.</p>
              </div>
              <div className={styles.heroArt} role="img" aria-label="The app reading a doctor's plan back in Hindi, with Sunita's visit saved">
                <div className={styles.window}>
                  <ReadbackPreview />
                </div>
                <VisitCard />
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section} id="how" aria-labelledby="how-h">
          <div className={`wrap ${styles.wrap} ${styles.split}`}>
            <div className={styles.splitText}>
              <h2 id="how-h" className={styles.h2}>
                A visit in three steps
              </h2>
              <ol className={styles.steps}>
                <li>
                  <h3>1. The doctor&apos;s plan, spoken in 20 seconds</h3>
                  <p>Hand over the phone at the end of the visit. The doctor says the problem, the medicines and the next step.</p>
                </li>
                <li>
                  <h3>2. A read-back in your language</h3>
                  <p>You hear the plan read aloud and say yes. Nothing is saved until you do, and you can correct it by voice.</p>
                </li>
                <li>
                  <h3>3. A doctor card for the next visit</h3>
                  <p>One screen in English: what you take now, what you reported, and every earlier visit.</p>
                </li>
              </ol>
            </div>
            <div className={styles.phoneFrame} role="img" aria-label="The doctor card: medicines taken now, with an unclear name flagged">
              <DoctorPreview />
            </div>

          </div>
        </section>

        <section className={`${styles.section} ${styles.sectionSurface}`} id="family" aria-labelledby="family-h">
          <div className={`wrap ${styles.wrap} ${styles.split}`}>
            <div className={styles.splitText}>
              <h2 id="family-h" className={styles.h2}>
                One phone for the whole family
              </h2>
              <p className={styles.sub}>
                Add parents and children once. Each person keeps their own card, and hears their plan in the language they
                understand.
              </p>
            </div>
            <div className={styles.uiGround}>
              <FamilyPreview />
            </div>
          </div>
        </section>

        <section className={styles.statement} id="languages" aria-labelledby="lang-h">
          <div className={`wrap ${styles.wrap}`}>
            <LiquidType id="lang-h">Heard in your own language</LiquidType>
            <ul className={styles.langRow} aria-label="Languages">
              {LANGUAGES.map((l) => (
                <li key={l.code} lang={l.html}>
                  {l.native}
                </li>
              ))}
            </ul>
            <p className={styles.sub}>
              Read-backs are spoken in all seven by Sarvam voices. The screen text is machine-translated and still needs
              checking by native speakers.
            </p>
          </div>
        </section>

        <section className={styles.section} id="checks" aria-labelledby="checks-h">
          <div className={`wrap ${styles.wrap}`}>
            <h2 id="checks-h" className={styles.h2}>
              Shows doubt instead of guessing
            </h2>
            <div className={styles.cards}>
              <article className={styles.card}>
                <div className={styles.cardArt}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- next/image adds an inline style the CSP blocks */}
                  <img src="/sample/prescription.svg" alt="A made-up prescription with one illegible line" className={styles.rx} />
                </div>
                <h3>Checks names against the prescription</h3>
                <p>Take a photo of the paper. The names the doctor said are matched to the printed ones.</p>
              </article>
              <article className={styles.card}>
                <div className={`${styles.cardArt} ${styles.cardArtUi}`} aria-hidden="true">
                  <p className={styles.uiMed}>
                    Metformin <span>500 mg</span>
                  </p>
                  <p className={styles.uiChips}>
                    <span className={styles.uiFlag}>Please check</span>
                    <span className={styles.uiMissing}>days not said</span>
                    <span className={styles.uiChip}>After food</span>
                  </p>
                </div>
                <h3>Never fills in a missing dose</h3>
                <p>If the doctor did not say how long, the card says &ldquo;not said&rdquo; and asks you to check.</p>
              </article>
            </div>
          </div>
        </section>

        <section className={`${styles.section} ${styles.sectionSurface}`} id="faq" aria-labelledby="faq-h">
          <div className={`wrap ${styles.wrap} ${styles.split}`}>
            <div className={styles.splitText}>
              <h2 id="faq-h" className={styles.h2}>
                Questions families ask
              </h2>
            </div>
            <div className={styles.faq}>
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className={`closing ${styles.closing}`} id="contact">
        <div className={`wrap ${styles.wrap}`}>
          <div className={styles.close}>
            <h2 className={styles.closeTitle}>See a whole visit before you set up</h2>
            <p className={styles.sub}>The sample family has a saved visit and a recorded consultation in Hindi.</p>
            <TrySample />
          </div>
          <div className={styles.footRow}>
            <p className={styles.footBrand}>
              <span className={styles.mark} aria-hidden="true">
                V
              </span>
              Voice Health Card
            </p>
            <nav className={styles.footLinks} aria-label="Footer">
              <a href="#how">How it works</a>
              <a href="#faq">Questions</a>
              <Link href="/start">Set up my family</Link>
            </nav>
            <p className={styles.legal}>
              © 2026 Voice Health Card · Built for Scaler × Wispr Flow, India Runs on Voice · Not medical advice
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
