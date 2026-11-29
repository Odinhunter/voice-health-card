"use client";

import { DoctorCardView } from "@/components/app/views/DoctorCardView";
import { PlanCard } from "@/components/app/views/PlanCard";
import appStyles from "@/components/app/app.module.css";
import { Icon, L } from "@/components/app/ui";
import { Avatar } from "@/components/people/Avatar";
import { languageInfo } from "@/lib/languages";
import { personTone } from "@/lib/people";
import { samplePlan, sampleSavedVisit } from "@/lib/sample";
import { sampleFamily, SAMPLE_OWNER_ID } from "@/lib/sample-family";
import styles from "./landing.module.css";

/**
 * The real app screens, drawn with the app's own components and the sample
 * family's data, for the front page. They are pictures here: inert, so no
 * control inside can be focused or pressed.
 */

// A fixed moment so the server and the browser draw the same thing.
const NOW = Date.UTC(2026, 10, 29, 6, 30);
const noop = () => undefined;

export function ReadbackPreview() {
  return (
    <div className={`${appStyles.app} ${styles.screen}`} lang="hi" inert>
      <div className={appStyles.body}>
        <div className={appStyles.headRow}>
          <p className={appStyles.screenTitle}>
            <L lang="hi-IN" k="isThisRight" big />
          </p>
          <span className={appStyles.speakBtnOn}>
            <Icon name="speaker" size={28} />
          </span>
        </div>
        <PlanCard plan={samplePlan("hi-IN")} lang="hi-IN" heading="h3" />
      </div>
    </div>
  );
}

export function DoctorPreview() {
  const { people } = sampleFamily("hi-IN", NOW);
  const owner = people.find((p) => p.id === SAMPLE_OWNER_ID) ?? null;
  const visits = [sampleSavedVisit(NOW, SAMPLE_OWNER_ID, "hi-IN")];
  // Only Sunita, so the card shows no person switcher (a sideways scroller has no place in a picture).
  return (
    <div className={`${appStyles.app} ${styles.screen}`} inert>
      <DoctorCardView
        person={owner}
        people={owner ? [owner] : []}
        visits={visits}
        now={NOW}
        onPick={noop}
        onPlay={noop}
        onEditPerson={noop}
        heading="h3"
      />
    </div>
  );
}

export function FamilyPreview() {
  const { people } = sampleFamily("hi-IN", NOW);
  return (
    <ul className={styles.familyList} inert>
      {people.map((p) => (
        <li key={p.id} className={styles.familyRow}>
          <Avatar name={p.name} tone={personTone(people, p.id)} size="lg" />
          <span className={styles.familyText}>
            <span className={styles.familyName}>{p.name}</span>
            <span className={styles.familyMeta}>
              {p.relation === "self" ? "Holds the phone" : p.relation === "inlaw" ? "Father-in-law" : "Grandson"} · hears{" "}
              <span lang={languageInfo(p.language).html}>{languageInfo(p.language).native}</span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
