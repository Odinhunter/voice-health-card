"use client";

import { useEffect, useState } from "react";
import styles from "./landing.module.css";

const STEPS = [{ text: "Doctor spoke for 21 seconds" }, { text: "Read back in हिन्दी" }, { text: "Lakshmi said yes" }];

/**
 * The small card over the hero's window: one visit, in three steps. It shows
 * finished first, holds, then the steps arrive one by one and it holds again.
 * Restarts when the pointer enters; a pause button stops it; reduced motion
 * shows the finished card only.
 */
export function VisitCard() {
  const [shown, setShown] = useState(STEPS.length);
  const [paused, setPaused] = useState(false);
  // Each round is one loop; changing it restarts the loop from the finished card.
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = [
      window.setTimeout(() => setShown(0), 1800),
      ...STEPS.map((_, i) => window.setTimeout(() => setShown(i + 1), 2200 + i * 700)),
      window.setTimeout(() => setRound((r) => r + 1), 2200 + STEPS.length * 700 + 1800),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [paused, round]);

  return (
    <div
      className={styles.visitCard}
      onPointerEnter={() => {
        if (!paused) {
          setShown(STEPS.length);
          setRound((r) => r + 1);
        }
      }}
    >
      <p className={styles.visitHead}>
        <span>Lakshmi&apos;s visit</span>
        <span className={shown === STEPS.length ? styles.visitChipOn : styles.visitChip}>Saved</span>
      </p>
      <ol className={styles.visitSteps}>
        {STEPS.map((step, i) => (
          <li key={step.text} className={i < shown ? styles.stepOn : styles.step}>
            <span className={styles.stepTick} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="14" height="14">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            {step.text}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={styles.pause}
        onClick={() => {
          setPaused((p) => !p);
          setShown(STEPS.length);
        }}
        aria-label={paused ? "Play the visit steps" : "Pause the visit steps"}
        aria-pressed={paused}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3v14H7zM14 5h3v14h-3z" />}
        </svg>
      </button>
    </div>
  );
}
