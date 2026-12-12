/**
 * Turns a PDF (usually a lab report forwarded on WhatsApp) into page photos,
 * so it goes through exactly the same reading and checking as a photo of a
 * paper. Each page is drawn at about 1600 px on its long side (well inside
 * iPhone canvas limits) and encoded as JPEG, one page at a time. The page's
 * printed text, when the PDF has any (scanned PDFs do not), is kept so the
 * numbers read from the image can be checked against it.
 *
 * pdf.js is loaded only when a PDF is chosen. Its worker and decoders are
 * served from /vendor/pdfjs (copied by scripts/vendor-pdfjs.mjs).
 */
import { withBase } from "@/lib/base-path";
import { MAX_PAGES } from "@/lib/papers/schema";

const LONG_SIDE = 1600;
const MAX_PDF_BYTES = 20 * 1024 * 1024;

export interface PdfPage {
  image: Blob;
  /** The page's printed text, line by line; empty for a scanned page. */
  lines: string[];
}

export interface PdfPages {
  pages: PdfPage[];
  /** Pages in the file; only the first MAX_PAGES are kept. */
  total: number;
}

/** Why a PDF could not be turned into pages. */
export type PdfProblem = "locked" | "unreadable" | "tooBig";

export class PdfError extends Error {
  constructor(readonly problem: PdfProblem) {
    super(problem);
  }
}

export function isPdf(file: Blob & { name?: string }): boolean {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name ?? "");
}

/** Groups text pieces into lines by their height on the page (top to bottom). */
export function textLines(items: { str: string; transform: number[] }[]): string[] {
  const rows: { y: number; parts: { x: number; str: string }[] }[] = [];
  for (const item of items) {
    if (!item.str.trim()) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    const row = rows.find((r) => Math.abs(r.y - y) <= 2);
    if (row) row.parts.push({ x, str: item.str });
    else rows.push({ y, parts: [{ x, str: item.str }] });
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((r) =>
      r.parts
        .sort((a, b) => a.x - b.x)
        .map((p) => p.str.trim())
        .join(" "),
    )
    .slice(0, 400);
}

export async function pdfToPages(file: Blob): Promise<PdfPages> {
  if (file.size > MAX_PDF_BYTES) throw new PdfError("tooBig");
  // Loaded on demand; the legacy build carries what older Safari lacks.
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = withBase("/vendor/pdfjs/pdf.worker.min.mjs");

  // pdf.js 6 compiles nothing with eval, so the page's policy needs no change.
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    enableXfa: false,
    wasmUrl: withBase("/vendor/pdfjs/wasm/"),
    cMapUrl: withBase("/vendor/pdfjs/cmaps/"),
    cMapPacked: true,
    standardFontDataUrl: withBase("/vendor/pdfjs/standard_fonts/"),
  });
  let doc;
  try {
    doc = await task.promise;
  } catch (err) {
    void task.destroy();
    // Matched by name: instanceof can fail across bundled chunks.
    throw new PdfError((err as { name?: string })?.name === "PasswordException" ? "locked" : "unreadable");
  }

  try {
    const total = doc.numPages;
    const pages: PdfPage[] = [];
    for (let n = 1; n <= Math.min(total, MAX_PAGES); n++) {
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(base.width, base.height) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new PdfError("unreadable");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const image = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new PdfError("unreadable"))), "image/jpeg", 0.85),
      );
      let lines: string[] = [];
      try {
        const text = await page.getTextContent();
        lines = textLines(text.items.filter((i): i is (typeof text.items)[number] & { str: string; transform: number[] } => "str" in i));
      } catch {
        // No text is fine: the page is read from its image.
      }
      pages.push({ image, lines });
      // Free each page before the next: phones share little canvas memory.
      page.cleanup();
      canvas.width = 0;
      canvas.height = 0;
    }
    if (!pages.length) throw new PdfError("unreadable");
    return { pages, total };
  } catch (err) {
    throw err instanceof PdfError ? err : new PdfError("unreadable");
  } finally {
    void task.destroy();
  }
}
