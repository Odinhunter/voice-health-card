"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useEffect, useState, ViewTransition } from "react";
import { t } from "@/i18n";
import { HandoverArt } from "@/components/art/HandoverArt";
import { Avatar } from "@/components/people/Avatar";
import { PersonForm } from "@/components/people/PersonForm";
import { addSampleFamily, createProfile, hasProfile } from "@/lib/client/profile";
import { htmlLang, LANGUAGES, languageInfo, type LanguageCode } from "@/lib/languages";
import type { PersonInput } from "@/lib/people";
import styles from "./onboarding.module.css";

type Step = "welcome" | "language" | "you" | "family";
const ORDER: Step[] = ["welcome", "language", "you", "family"];

/**
 * First run: pick a language, say who you are, add the family. Nothing here
 * leaves the phone. "Try with a sample family" skips straight into the app.
 */
export default function Onboarding() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [step, setStep] = useState<Step>("welcome");
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [owner, setOwner] = useState<PersonInput | null>(null);
  const [family, setFamily] = useState<PersonInput[]>([]);
  const [formKey, setFormKey] = useState(0);
  // The add-a-person form opens on demand, so a half-typed person is never hidden under the finish button.
  const [adding, setAdding] = useState(true);
  const [busy, setBusy] = useState(false);

  // The app's code loads while onboarding is open, so finishing goes straight to a drawn home screen.
  useEffect(() => {
    router.prefetch("/app");
    void import("@/components/app/VoiceApp");
  }, [router]);

  // Someone who already set up goes straight to their card.
  useEffect(() => {
    let cancelled = false;
    void hasProfile().then((yes) => {
      if (cancelled) return;
      if (yes) router.replace("/app");
      else setChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const go = (next: Step) => {
    const forward = ORDER.indexOf(next) > ORDER.indexOf(step);
    startTransition(() => {
      addTransitionType(forward ? "push" : "pop");
      setStep(next);
    });
  };

  const trySample = async () => {
    setBusy(true);
    await addSampleFamily(step === "welcome" ? "en-IN" : language, step === "welcome" ? "hi-IN" : language);
    router.replace("/app");
  };

  const finish = async (people: PersonInput[]) => {
    if (!owner) return;
    setBusy(true);
    await createProfile(language, owner, people);
    router.replace("/app");
  };

  if (!checked) return <div className="app-loading" role="status" aria-label="Loading" />;

  const stepNumber = ORDER.indexOf(step);
  const back = step === "welcome" ? null : ORDER[stepNumber - 1];

  let content: React.ReactNode;
  switch (step) {
    case "welcome":
      content = (
        <div className={styles.welcome}>
          <HandoverArt className={styles.art} />
          <h1 className={styles.hero}>{t(language, "onb.welcome")}</h1>
          <p className={styles.lead}>{t(language, "onb.welcomeHint")}</p>
          <div className={styles.footerStack}>
            <button type="button" className={styles.primary} onClick={() => go("language")}>
              {t(language, "onb.start")}
            </button>
            <button type="button" className={styles.secondary} onClick={() => void trySample()} disabled={busy}>
              {t(language, "onb.sample")}
            </button>
            <p className={styles.privacy}>{t(language, "onb.privacy")}</p>
          </div>
        </div>
      );
      break;
    case "language":
      content = (
        <div className={styles.step}>
          <h1 className={styles.title}>
            {t(language, "onb.pickLanguage")}
            {language !== "en-IN" && (
              <span className={styles.titleEnglish} lang="en">
                {t("en-IN", "onb.pickLanguage")}
              </span>
            )}
          </h1>
          <ul className={styles.langGrid}>
            {LANGUAGES.map((l) => (
              <li key={l.code}>
                <button
                  type="button"
                  className={language === l.code ? styles.langOn : styles.lang}
                  aria-pressed={language === l.code}
                  onClick={() => setLanguage(l.code)}
                >
                  <span className={styles.langNative} lang={l.html}>
                    {l.native}
                  </span>
                  {l.code !== "en-IN" && <span className={styles.langEnglish}>{l.name}</span>}
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.footerStack}>
            <button type="button" className={styles.primary} onClick={() => go("you")}>
              {t(language, "onb.next")}
            </button>
          </div>
        </div>
      );
      break;
    case "you":
      content = (
        <div className={styles.step}>
          <h1 className={styles.title}>{t(language, "onb.you")}</h1>
          <p className={styles.hint}>{t(language, "onb.youHint")}</p>
          <PersonForm
            lang={language}
            owner
            initial={null}
            defaultLanguage={owner?.language ?? language}
            submitLabel={t(language, "onb.next")}
            onSubmit={(input) => {
              setOwner(input);
              go("family");
            }}
          />
        </div>
      );
      break;
    case "family":
      content = (
        <div className={styles.step}>
          <h1 className={styles.title}>{t(language, "onb.family")}</h1>
          <p className={styles.hint}>{t(language, "onb.familyHint")}</p>
          <ul className={styles.people}>
            {owner && (
              <li className={styles.person}>
                <Avatar name={owner.name} tone={0} />
                <span className={styles.personText}>
                  <span className={styles.personName}>{owner.name}</span>
                  <span className={styles.personMeta}>
                    {t(language, "relation.self")} · <span lang={htmlLang(owner.language)}>{languageInfo(owner.language).native}</span>
                  </span>
                </span>
              </li>
            )}
            {family.map((p, i) => (
              <li key={`${p.name}-${i}`} className={styles.person}>
                <Avatar name={p.name} tone={i + 1} />
                <span className={styles.personText}>
                  <span className={styles.personName}>{p.name}</span>
                  <span className={styles.personMeta}>
                    {t(language, `relation.${p.relation}`)} · <span lang={htmlLang(p.language)}>{languageInfo(p.language).native}</span>
                  </span>
                </span>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`${t(language, "removePerson")}: ${p.name}`}
                  onClick={() => setFamily((f) => f.filter((_, j) => j !== i))}
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          {adding ? (
            <section className={styles.addCard} aria-label={t(language, "addPerson")}>
              <h2 className={styles.addTitle}>{family.length === 0 ? t(language, "addPerson") : t(language, "onb.addAnother")}</h2>
              <PersonForm
                key={formKey}
                lang={language}
                initial={null}
                defaultLanguage={language}
                submitLabel={t(language, "addPerson")}
                onSubmit={(input) => {
                  setFamily((f) => [...f, input]);
                  setFormKey((k) => k + 1);
                  setAdding(false);
                }}
                extra={
                  family.length > 0 ? (
                    <button type="button" className={styles.textBtn} onClick={() => setAdding(false)}>
                      {t(language, "onb.cancel")}
                    </button>
                  ) : null
                }
              />
            </section>
          ) : (
            <button type="button" className={styles.addBtn} onClick={() => setAdding(true)}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              {t(language, "onb.addAnother")}
            </button>
          )}
          <div className={styles.footerStack}>
            {family.length === 0 ? (
              <button type="button" className={styles.secondary} onClick={() => void finish([])} disabled={busy}>
                {t(language, "onb.justMe")}
              </button>
            ) : (
              !adding && (
                <button type="button" className={styles.primary} onClick={() => void finish(family)} disabled={busy}>
                  {t(language, "onb.finish")}
                </button>
              )
            )}
          </div>
        </div>
      );
      break;
  }

  // The header is part of each step, so it slides in with the step instead of popping in afterwards.
  const header =
    step === "welcome" ? null : (
      <header className={styles.top}>
        <button type="button" className={styles.backBtn} onClick={() => back && go(back)} aria-label={t(language, "back")}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className={styles.progress} aria-live="polite">
          {t(language, "onb.step", { n: stepNumber, total: ORDER.length - 1 })}
        </p>
        <span className={styles.dots} aria-hidden="true">
          {ORDER.slice(1).map((s, i) => (
            <span key={s} className={i < stepNumber ? styles.dotOn : styles.dot} />
          ))}
        </span>
      </header>
    );

  return (
    <div className={styles.shell} lang={htmlLang(language)}>
      <ViewTransition
        key={step}
        enter={{ push: "push", pop: "pop", default: "none" }}
        exit={{ push: "push", pop: "pop", default: "none" }}
        default="none"
      >
        <div className={styles.stepFrame}>
          {header}
          <main className={styles.body}>{content}</main>
        </div>
      </ViewTransition>
    </div>
  );
}
