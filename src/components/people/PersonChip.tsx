"use client";

import { useEffect, useId, useRef, useState } from "react";
import { both } from "@/components/app/ui";
import type { LanguageCode } from "@/lib/languages";
import { personTone, type Person } from "@/lib/people";
import { Avatar } from "./Avatar";
import { firstName, PersonSwitch } from "./PersonSwitch";
import styles from "./switch.module.css";

/**
 * Whose card is open, in the title bar. Tapping it unfolds the family row just
 * below (no pop-up); picking someone folds it again. With one person it is a
 * plain label.
 */
export function PersonChip({
  lang,
  people,
  active,
  onPick,
  label,
}: {
  lang: LanguageCode;
  people: Person[];
  active: Person | null;
  onPick: (id: string) => void;
  /** "Whose card", in the screen's language. */
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const chip = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // On open, focus the person already chosen; Escape closes and returns to the chip.
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      chip.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!active) return null;
  const face = (
    <>
      <Avatar name={active.name} tone={personTone(people, active.id)} size="sm" />
      <span className={styles.chipName}>{firstName(active.name)}</span>
    </>
  );
  if (people.length < 2) return <span className={styles.chipStatic}>{face}</span>;

  return (
    <>
      <button
        ref={chip}
        type="button"
        className={open ? styles.chipOpen : styles.chip}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${both(lang, "whoseCard")}: ${firstName(active.name)}`}
        onClick={() => setOpen((o) => !o)}
      >
        {face}
        <svg className={styles.chipChevron} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div ref={panel} id={panelId} className={styles.chipPanel} hidden={!open}>
        <PersonSwitch
          lang={lang}
          people={people}
          active={active}
          label={label}
          onPick={(id) => {
            onPick(id);
            setOpen(false);
            chip.current?.focus();
          }}
        />
      </div>
    </>
  );
}
