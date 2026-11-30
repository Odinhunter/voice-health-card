"use client";

import { buildRecordsPdf, MAX_RECORDS_FILE_BYTES, readRecords, toRecords } from "@/lib/records";
import * as db from "./db";
import { removeSampleFamily } from "./profile";

/** Downloads every person's visits as one PDF that can also be imported on another phone. */
export async function downloadRecords(): Promise<void> {
  const settings = await db.loadSettings();
  const [people, visits, doses] = await Promise.all([db.loadPeople(), db.loadVisits(settings.ownerId), db.loadDoses()]);
  const now = Date.now();
  const pdf = buildRecordsPdf(toRecords(settings, people, visits, doses, now));
  const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `parchi-records-${new Date(now).toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoked later: some phones read the file after the click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export type ImportResult = { ok: true; people: number; visits: number } | { ok: false; reason: "tooBig" | "notRecords" };

/**
 * Adds the records from a Parchi PDF to this phone. Records with the same id
 * are replaced (they are the same record). On a phone with no family yet, the
 * file's phone holder becomes this phone's.
 */
export async function importRecords(file: File): Promise<ImportResult> {
  if (file.size > MAX_RECORDS_FILE_BYTES) return { ok: false, reason: "tooBig" };
  const records = readRecords(await file.text());
  if (!records || records.people.length === 0) return { ok: false, reason: "notRecords" };

  let settings = await db.loadSettings();
  // Real records replace the made-up sample family.
  if (settings.sampleFamily && records.people.some((p) => !p.sample)) settings = await removeSampleFamily();

  for (const p of records.people) await db.savePerson(p);
  for (const v of records.visits) await db.saveVisit({ ...v, audio: null, audioType: null, photo: null, photoType: null });
  for (const d of records.doses) await db.saveDose(d);

  if (!settings.ownerId) {
    const owner = records.people.find((p) => p.id === records.ownerId) ?? records.people[0];
    await db.saveSettings({
      ...settings,
      language: settings.language ?? records.language ?? owner.language,
      ownerId: owner.id,
      activePersonId: owner.id,
      sampleFamily: records.people.some((p) => p.sample),
    });
  }
  return { ok: true, people: records.people.length, visits: records.visits.length };
}
