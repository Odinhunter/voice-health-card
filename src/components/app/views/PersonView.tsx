import { useState } from "react";
import { t } from "@/i18n";
import { PersonForm } from "@/components/people/PersonForm";
import type { LanguageCode } from "@/lib/languages";
import type { Person, PersonInput } from "@/lib/people";
import styles from "../app.module.css";
import { Icon } from "../ui";

/** Add a family member, or edit one. Shown on their doctor card; kept only on this phone. */
export function PersonView({
  lang,
  person,
  canRemove,
  onSave,
  onRemove,
  onHistory,
  onInterview,
  holder = null,
}: {
  lang: LanguageCode;
  person: Person | null;
  canRemove: boolean;
  onSave: (input: PersonInput) => void;
  onRemove: () => void;
  /** Opens this person's health history (only for someone already saved). */
  onHistory: (() => void) | null;
  /** Adding someone new: saves them and starts their health-history interview. */
  onInterview?: (input: PersonInput) => void;
  /** The phone holder, to check a birthday against the relation. */
  holder?: Person | null;
}) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  return (
    <div className={styles.body}>
      {onHistory && (
        <button type="button" className={styles.historyRow} onClick={onHistory}>
          <span className={styles.historyName}>{t(lang, "hx.title")}</span>
          <Icon name="chevron" size={20} />
        </button>
      )}
      <PersonForm
        lang={lang}
        initial={person}
        owner={person?.relation === "self"}
        language={lang}
        submitLabel={t(lang, "saveDetails")}
        onSubmit={onSave}
        onInterview={person ? undefined : onInterview}
        holder={person?.relation === "self" ? null : holder}
        extra={
          canRemove && person ? (
            <button
              type="button"
              className={styles.dangerBtn}
              onClick={() => (confirmRemove ? onRemove() : setConfirmRemove(true))}
            >
              {confirmRemove ? t(lang, "removePersonConfirm", { name: person.name }) : t(lang, "removePerson")}
            </button>
          ) : null
        }
      />
    </div>
  );
}
