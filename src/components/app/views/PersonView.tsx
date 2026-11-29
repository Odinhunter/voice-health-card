import { useState } from "react";
import { t } from "@/i18n";
import { PersonForm } from "@/components/people/PersonForm";
import type { LanguageCode } from "@/lib/languages";
import type { Person, PersonInput } from "@/lib/people";
import styles from "../app.module.css";

/** Add a family member, or edit one. Shown on their doctor card; kept only on this phone. */
export function PersonView({
  lang,
  person,
  canRemove,
  onSave,
  onRemove,
}: {
  lang: LanguageCode;
  person: Person | null;
  canRemove: boolean;
  onSave: (input: PersonInput) => void;
  onRemove: () => void;
}) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  return (
    <div className={styles.body}>
      <p className={styles.lead}>{t(lang, "patientDetailsHint")}</p>
      <PersonForm
        lang={lang}
        initial={person}
        owner={person?.relation === "self"}
        defaultLanguage={person?.language ?? lang}
        submitLabel={t(lang, "saveDetails")}
        onSubmit={onSave}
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
