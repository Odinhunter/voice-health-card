"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { both } from "@/components/app/ui";
import type { LanguageCode } from "@/lib/languages";
import { personTone, type Person } from "@/lib/people";
import { Avatar } from "./Avatar";
import { firstName } from "./PersonSwitch";
import styles from "./switch.module.css";

/**
 * Whose card is open, in the title bar. Tapping it drops down a short list of
 * the family right under it; picking someone closes it. With one person it is
 * a plain label.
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
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // On open, focus the person already chosen. Escape or a tap outside closes it.
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      chip.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  if (!active) return null;
  const face = (
    <>
      <Avatar name={active.name} tone={personTone(people, active.id)} size="sm" />
      <span className={styles.chipName}>{firstName(active.name)}</span>
    </>
  );
  if (people.length < 2) return <span className={styles.chipStatic}>{face}</span>;

  const pick = (id: string) => {
    onPick(id);
    setOpen(false);
    chip.current?.focus();
  };

  // Up and down move between people, as in any list.
  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(list.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  return (
    <div ref={wrap} className={styles.chipWrap}>
      <button
        ref={chip}
        type="button"
        className={open ? styles.chipOpen : styles.chip}
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${both(lang, "whoseCard")}: ${firstName(active.name)}`}
        onClick={() => setOpen((o) => !o)}
      >
        {face}
        <svg className={styles.chipChevron} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div
        ref={list}
        id={listId}
        className={styles.menu}
        role="radiogroup"
        aria-label={label}
        hidden={!open}
        onKeyDown={onListKey}
      >
        {people.map((p) => {
          const on = p.id === active.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              className={on ? styles.menuItemOn : styles.menuItem}
              onClick={() => pick(p.id)}
            >
              <Avatar name={p.name} tone={personTone(people, p.id)} size="sm" />
              <span className={styles.menuName}>{p.name}</span>
              {on && (
                <svg className={styles.menuTick} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
