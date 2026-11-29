import Link from "next/link";
import { TrySample } from "./StartButtons";
import styles from "./landing.module.css";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#family", label: "Families" },
  { href: "#checks", label: "Checks" },
  { href: "#faq", label: "Questions" },
];

/** One fixed bar. On a phone the links fold into a full-screen menu (a details element, no script). */
export function Nav() {
  return (
    <header className={`nav ${styles.nav}`} id="top">
      <div className={`wrap ${styles.navInner}`}>
        <a href="#top" className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            V
          </span>
          Voice Health Card
        </a>
        <nav className={styles.navLinks} aria-label="Sections">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className={styles.navAction}>
          <TrySample />
        </div>
        <details className={styles.menu}>
          <summary className={styles.menuButton} aria-label="Menu">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </summary>
          <div className={styles.menuPanel}>
            {LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
            <Link href="/start">Set up my family</Link>
          </div>
        </details>
      </div>
    </header>
  );
}
