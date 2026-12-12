import { z } from "zod";

/**
 * Old papers: prescriptions, lab reports and hospital papers, photographed
 * by the family and kept only on this phone. Each paper is read by the
 * vision model one page at a time; everything it returns is checked in code
 * (papers/check.ts) and confirmed by the family before the doctor card shows it.
 *
 * Page images live in their own store (PaperPage), so lists never load them.
 */

export const PAPER_KINDS = ["prescription", "lab", "discharge", "other"] as const;
export type PaperKind = (typeof PAPER_KINDS)[number];

/**
 * waiting: saved, not read yet (no connection, no key, or in the queue);
 * reading: being read now; read: read, waiting for the family to check it;
 * failed: could not be read (Retry); confirmed: checked by the family.
 */
export const PAPER_STATUSES = ["waiting", "reading", "read", "failed", "confirmed"] as const;
export type PaperStatus = (typeof PAPER_STATUSES)[number];

export const MAX_PAGES = 6;

const text = (max: number) => z.string().trim().min(1).max(max);

/** One test row, copied as printed. `outside` is worked out in code from the printed range, never by the AI. */
export const PaperTestSchema = z.object({
  name: text(80),
  value: text(40),
  unit: text(30).nullable(),
  range: text(60).nullable(),
  /** High/low only when the paper itself prints it (H, L, ↑, ↓). */
  flag: z.enum(["high", "low"]).nullable(),
  /** High/low against the printed range, when value and range are both numbers. */
  outside: z.enum(["high", "low"]).nullable(),
  /** The value does not look like a result (no number, not "positive"/"negative" and so on). */
  unclear: z.boolean(),
  /** From a PDF: the value was found printed next to the test's name in the PDF's own text (checked in code). */
  inPdf: z.boolean().optional(),
});
export type PaperTest = z.infer<typeof PaperTestSchema>;

export const PaperMedicineSchema = z.object({ name: text(80), strength: text(40).nullable() });
export type PaperMedicine = z.infer<typeof PaperMedicineSchema>;

/** What one page (or a whole paper, once merged) says. */
export const PaperReadingSchema = z.object({
  kind: z.enum(PAPER_KINDS),
  /** The date as printed, and as YYYY-MM-DD when code could read it (day first, as in India). */
  dateText: text(40).nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  facility: text(120).nullable(),
  doctor: text(80).nullable(),
  patientName: text(80).nullable(),
  tests: z.array(PaperTestSchema).max(80),
  diagnoses: z.array(text(160)).max(20),
  medicines: z.array(PaperMedicineSchema).max(30),
  procedures: z.array(text(160)).max(10),
});
export type PaperReading = z.infer<typeof PaperReadingSchema>;

export const PaperSchema = z.object({
  id: text(64),
  personId: text(64),
  addedAt: z.number().int().nonnegative(),
  /** How many pages; each is a PaperPage with index 0..pages-1. */
  pages: z.number().int().min(1).max(MAX_PAGES),
  /** Each page's reading once read (null: not read yet). */
  pageReadings: z.array(PaperReadingSchema.nullable()).max(MAX_PAGES),
  status: z.enum(PAPER_STATUSES),
  /** Failed reads in a row, for the automatic retry. */
  failures: z.number().int().nonnegative(),
  /** Why it failed, as an error code, to pick the message. */
  error: text(40).nullable(),
  /** What the family confirmed: the kind and the date (they may correct the reading). */
  kind: z.enum(PAPER_KINDS).nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  /** The family said whose paper this is, after a name that did not match. */
  nameConfirmed: z.boolean(),
  confirmedAt: z.number().int().nonnegative().nullable(),
  /** Sample papers show a bundled image instead of stored pages. */
  sample: z.boolean(),
  imageUrl: z.string().startsWith("/").max(200).nullable(),
  /** Added as a PDF: how many pages the file had (only the first MAX_PAGES are kept). */
  pdfPages: z.number().int().positive().max(10_000).nullable().optional(),
});
export type Paper = z.infer<typeof PaperSchema>;

/** One page's photo: a JPEG, with its SHA-256 so the same photo is not added twice. */
export interface PaperPage {
  id: string;
  paperId: string;
  personId: string;
  index: number;
  image: Blob;
  hash: string;
  /** From a PDF with printed text: that text, line by line, to check what is read from the image. */
  lines?: string[];
}

export const pageId = (paperId: string, index: number) => `${paperId}:${index}`;

export function newPaper(id: string, personId: string, now: number): Paper {
  return {
    id,
    personId,
    addedAt: now,
    pages: 1,
    pageReadings: [null],
    status: "waiting",
    failures: 0,
    error: null,
    kind: null,
    date: null,
    nameConfirmed: false,
    confirmedAt: null,
    sample: false,
    imageUrl: null,
  };
}
