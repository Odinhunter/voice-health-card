import { initialOf } from "@/lib/people";
import styles from "./people.module.css";

const TONES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

/** A person's initial in their fixed colour. */
export function Avatar({ name, tone, size = "md" }: { name: string; tone: number; size?: "sm" | "md" | "lg" }) {
  const sizeClass = size === "sm" ? styles.avatarSm : size === "lg" ? styles.avatarLg : styles.avatar;
  return (
    <span className={`${sizeClass} ${TONES[tone % TONES.length]}`} aria-hidden="true">
      {initialOf(name)}
    </span>
  );
}
