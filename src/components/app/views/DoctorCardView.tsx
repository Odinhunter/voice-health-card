"use client";

import { useEffect, useState } from "react";
import { buildDoctorCard, CARD_VISIT_LIMIT, type CardMedicine } from "@/lib/doctor-card";
import { ageFrom, type Person } from "@/lib/people";
import { isDoctorSaid, type Speaker } from "@/lib/plan";
import type { Visit } from "@/lib/types";
import styles from "../app.module.css";
import { Icon, SourceDot } from "../ui";
import { withBase } from "@/lib/base-path";

/**
 * One screen for the next doctor. Always in English, whatever language the
 * patient uses, and medicine names exactly as they were written or said.
 */

const TIMING_WORD = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Night" } as const;
const FOOD_WORD = {
  before_food: "before food",
  after_food: "after food",
  with_food: "with food",
  empty_stomach: "empty stomach",
} as const;
const SEX_WORD = { F: "Female", M: "Male", other: "Other" } as const;
const SAID_BY: Record<Speaker, string> = {
  doctor: "Doctor said",
  patient: "Patient said",
  family: "Family said",
  chemist: "Chemist said",
  unknown: "Speaker not known",
};
const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const formatDate = (ms: number) => shortDate.format(ms);
const isToday = (ms: number, now: number) => new Date(ms).toDateString() === new Date(now).toDateString();

function medicineDetails(m: CardMedicine): string {
  const parts: string[] = [];
  if (m.dose) parts.push(m.dose);
  parts.push(m.timing.length > 0 ? m.timing.map((x) => TIMING_WORD[x]).join(", ") : "time not said");
  if (m.food) parts.push(FOOD_WORD[m.food]);
  parts.push(m.day !== null && m.days !== null ? `day\u00a0${m.day}\u00a0of\u00a0${m.days}` : "duration not said");
  return parts.join(" · ");
}

/** Who said it, in words (the dot alone is too easy to miss), and who it was for. */
function Source({ speaker, forWhom }: { speaker: Speaker; forWhom: string }) {
  return (
    <span className={styles.dcSource}>
      <SourceDot doctor={isDoctorSaid(speaker)} />
      {SAID_BY[speaker]}
      {forWhom !== "self" && <span className={styles.dcFlag}>for {forWhom}</span>}
    </span>
  );
}

export function DoctorCardView({
  person,
  visits,
  now,
  onPlay,
  heading: H = "h2",
  showDate = true,
}: {
  person: Person | null;
  /** This person's visits only. */
  visits: Visit[];
  now: number;
  onPlay: (visit: Visit) => void;
  /** h3 when the card is shown inside another page (the front page's preview). */
  heading?: "h2" | "h3";
  /** False in the front page's picture, which is drawn at a fixed date that would soon look stale. */
  showDate?: boolean;
}) {
  const card = buildDoctorCard(visits, now);
  const [photo, setPhoto] = useState<{ id: string; src: string } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const shownVisits = showAll ? card.visits : card.visits.slice(0, CARD_VISIT_LIMIT);
  // When every current medicine has the same source, it is said once under the heading.
  const first = card.takingNow[0];
  const oneSource =
    first && card.takingNow.every((m) => m.speaker === first.speaker && m.forWhom === first.forWhom) ? first : null;

  // Release the photo's temporary URL when it is closed or the screen is left.
  useEffect(
    () => () => {
      if (photo?.src.startsWith("blob:")) URL.revokeObjectURL(photo.src);
    },
    [photo],
  );

  const togglePhoto = (visit: Visit) => {
    if (photo?.id === visit.id) return setPhoto(null);
    if (visit.photo && visit.photoType) {
      setPhoto({ id: visit.id, src: URL.createObjectURL(new Blob([visit.photo], { type: visit.photoType })) });
    } else if (visit.photoUrl) setPhoto({ id: visit.id, src: withBase(visit.photoUrl) });
  };

  const age = person ? ageFrom(person.birthYear, now) : null;
  const facts = [
    age !== null ? `${age} years` : "age not given",
    person?.sex ? SEX_WORD[person.sex] : "sex not given",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={styles.body} lang="en">

      <div className={styles.dcHead}>
        <div className={styles.dcWho}>
          <p className={styles.dcName}>{person?.name ?? "Name not given"}</p>
          <p className={styles.dcFacts}>{facts}</p>
          {showDate && <p className={styles.dcDate}>As of {formatDate(now)}</p>}
        </div>
      </div>

      <section className={styles.dcSection} aria-labelledby="dc-now">
        <H id="dc-now" className={styles.dcTitle}>
          Taking now
        </H>
        {oneSource && <Source speaker={oneSource.speaker} forWhom={oneSource.forWhom} />}
        {card.takingNow.length === 0 ? (
          <p className={styles.dcEmpty}>No current medicines recorded</p>
        ) : (
          <ul className={styles.dcList}>
            {card.takingNow.map((m) => (
              <li key={m.key} className={styles.dcMed}>
                <span className={styles.dcMedName}>
                  {m.name} {m.strength ?? <span className={styles.dcMissing}>strength not said</span>}
                  {/* A family check never hides the doubt: the doctor still sees the name was unclear. */}
                  {m.nameStatus === "unclear" && (
                    <span className={styles.dcFlag}>
                      {m.checkedAt
                        ? `name unclear on photo; family checked the paper on ${formatDate(m.checkedAt)}`
                        : "name unclear, check prescription"}
                    </span>
                  )}
                  {m.nameStatus === "verified" && <span className={styles.dcOk}>matches photo</span>}
                </span>
                <span className={styles.dcMedDetail}>
                  {/* "day 3 of 30" already dates the course; the start date is only needed without it. */}
                  {medicineDetails(m)}
                  {m.days === null && <> · since {formatDate(m.startedAt)}</>}
                </span>
                {!oneSource && <Source speaker={m.speaker} forWhom={m.forWhom} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      {card.patientSays.length > 0 && (
        <section className={styles.dcPatient} aria-labelledby="dc-patient">
          <H id="dc-patient" className={styles.dcTitle}>
            Patient says
          </H>
          <ul className={styles.dcList}>
            {card.patientSays.map((n) => (
              <li key={n.key} className={styles.dcNote}>
                <span className={styles.dcNoteDate}>{formatDate(n.at)}</span> {n.text}
                {n.forWhom !== "self" && <span className={styles.dcFlag}>for {n.forWhom}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.dcSection} aria-labelledby="dc-visits">
        <H id="dc-visits" className={styles.dcTitle}>
          Visits
        </H>
        {card.visits.length === 0 ? (
          <p className={styles.dcEmpty}>No visits recorded</p>
        ) : (
          <ul className={styles.dcList}>
            {shownVisits.map((cv) => {
              const visit = visits.find((v) => v.id === cv.id);
              if (!visit) return null;
              const hasAudio = !!(visit.audio || visit.audioUrl);
              const hasPhoto = !!(visit.photo || visit.photoUrl);
              return (
                <li key={cv.id} className={styles.dcVisit}>
                  <p className={styles.dcVisitHead}>
                    <span className={styles.dcVisitDate}>{isToday(cv.at, now) ? "Today" : formatDate(cv.at)}</span>{" "}
                    {cv.problem ?? "Problem not said"}
                  </p>
                  {/* Medicines still taken are already under "Taking now"; only the rest are listed. */}
                  {cv.medicines.length > 0 && (
                    <p className={styles.dcMedDetail}>
                      {cv.medicines
                        .filter((m) => !m.stillTaking)
                        .map((m) => m.label)
                        .join(", ")}
                      {cv.medicines.some((m) => m.stillTaking) && (
                        <span className={styles.dcMuted}>
                          {cv.medicines.every((m) => m.stillTaking)
                            ? "Medicines listed under Taking now"
                            : `; ${cv.medicines.filter((m) => m.stillTaking).length} more under Taking now`}
                        </span>
                      )}
                    </p>
                  )}
                  {cv.nextStep && <p className={styles.dcMedDetail}>Next: {cv.nextStep}</p>}
                  <Source speaker={cv.speaker} forWhom={cv.forWhom} />
                  {(hasAudio || hasPhoto) && (
                    <div className={styles.dcActions}>
                      {hasAudio && (
                        <button type="button" className={styles.dcBtn} onClick={() => onPlay(visit)}>
                          <Icon name="play" size={16} /> Recording
                        </button>
                      )}
                      {hasPhoto && (
                        <button
                          type="button"
                          className={styles.dcBtn}
                          onClick={() => togglePhoto(visit)}
                          aria-expanded={photo?.id === visit.id}
                        >
                          <Icon name="camera" size={16} /> Prescription
                        </button>
                      )}
                    </div>
                  )}
                  {photo?.id === visit.id && (
                    // eslint-disable-next-line @next/next/no-img-element -- local photo; next/image adds an inline style the CSP blocks
                    <img className={styles.paperImg} src={photo.src} alt={`Prescription from ${formatDate(cv.at)}`} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {!showAll && card.visits.length > CARD_VISIT_LIMIT && (
          <button type="button" className={styles.ghostBtn} onClick={() => setShowAll(true)}>
            Show all {card.visits.length} visits
          </button>
        )}
      </section>

      <p className={styles.dcFoot}>
        Made on the patient&apos;s phone from recordings and prescription photos. Not a prescription. Please check
        before acting on it.
      </p>
    </div>
  );
}
