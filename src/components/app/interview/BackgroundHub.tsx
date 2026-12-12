"use client";

import { useEffect, useRef, useState } from "react";
import { t, type StringKey } from "@/i18n";
import { TOPICS, type Background, type Topic } from "@/lib/background/schema";
import { nextOpenTopic, progress } from "@/lib/interview/machine";
import { htmlLang, type LanguageCode } from "@/lib/languages";
import type { Person } from "@/lib/people";
import appStyles from "../app.module.css";
import { Icon } from "../ui";
import { itemLabel } from "./items";
import styles from "./interview.module.css";

/**
 * One person's health history at a glance: how much is answered, each topic
 * with what was said (or "Not asked yet"), and Start or Continue. Tapping a
 * topic answers or changes just that one. Never compulsory.
 */
export function BackgroundHub({
  lang,
  person,
  bg,
  papers,
  onPapers,
  onStart,
  onDelete,
}: {
  lang: LanguageCode;
  person: Person;
  bg: Background | null;
  /** How many old papers this person has. */
  papers: number;
  onPapers: () => void;
  onStart: (only: Topic | null) => void;
  onDelete: () => void;
}) {
  const { done, total } = progress(bg);
  const next = nextOpenTopic(bg);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fill = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    fill.current?.style.setProperty("--fill", String(done / total));
  }, [done, total]);

  const status = (topic: Topic): { text: string; open: boolean } => {
    const state = bg?.topics[topic];
    if (bg?.draft?.topic === topic) return { text: t(lang, "hx.inProgress"), open: true };
    if (!state) return { text: t(lang, "hx.notAsked"), open: true };
    if (topic === "habits") {
      const q = bg?.quick ?? {};
      const bits = [q.bloodGroup && q.bloodGroup !== "unknown" ? q.bloodGroup : null].filter(Boolean);
      return { text: bits.length ? bits.join(" · ") : t(lang, state.status === "answered" ? "hx.status.none" : (`hx.status.${state.status}` as StringKey)), open: false };
    }
    const items = (bg?.items ?? []).filter((i) => i.topic === topic);
    if (items.length) return { text: items.map((i) => itemLabel(i, lang)).join(", "), open: false };
    return { text: t(lang, state.status === "answered" ? "hx.status.none" : (`hx.status.${state.status}` as StringKey)), open: false };
  };

  return (
    <div className={appStyles.body} lang={htmlLang(lang)}>
      <div className={styles.hubHead}>
        <p className={styles.progressText}>{t(lang, "hx.progress", { done, total })}</p>
        <div className={styles.bar} aria-hidden="true">
          <div ref={fill} className={styles.barFill} />
        </div>
      </div>

      {next && (
        <div className={styles.stack}>
          <button type="button" className={appStyles.primaryBtn} onClick={() => onStart(null)}>
            {done === 0 && !bg?.draft ? t(lang, "hx.start") : t(lang, "hx.continue", { topic: t(lang, `hx.topic.${next}` as StringKey) })}
          </button>
          {done === 0 && <p className={styles.note}>{t(lang, "hx.startNote")}</p>}
        </div>
      )}

      <ul className={styles.topics}>
        {TOPICS.map((topic) => {
          const s = status(topic);
          return (
            <li key={topic}>
              <button type="button" className={styles.topicBtn} onClick={() => onStart(topic)}>
                <span className={styles.topicText}>
                  <span className={styles.topicName}>{t(lang, `hx.topic.${topic}` as StringKey)}</span>
                  <span className={s.open ? `${styles.topicStatus} ${styles.topicOpen}` : styles.topicStatus}>{s.text}</span>
                </span>
                {bg?.topics[topic] ? (
                  <span className={styles.topicCheck} aria-hidden="true">
                    <Icon name="check" size={22} />
                  </span>
                ) : (
                  <Icon name="chevron" size={20} />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <button type="button" className={`${styles.topicBtn} ${styles.papersRow}`} onClick={onPapers}>
        <span className={styles.topicText}>
          <span className={styles.topicName}>{t(lang, "hx.papersRow")}</span>
          <span className={papers ? styles.topicStatus : `${styles.topicStatus} ${styles.topicOpen}`}>
            {papers ? t(lang, "hx.papersCount", { n: papers }) : t(lang, "hx.papersNone")}
          </span>
        </span>
        <Icon name="camera" size={22} />
      </button>

      {bg && (done > 0 || bg.draft) && (
        <button
          type="button"
          className={appStyles.dangerBtn}
          onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}
        >
          {confirmDelete ? t(lang, "hx.deleteConfirm") : t(lang, "hx.delete")}
        </button>
      )}
      <p className={styles.foot}>
        {t(lang, "hx.onPhone")} · {person.name}
      </p>
    </div>
  );
}
