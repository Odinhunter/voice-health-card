import { t, type StringKey } from "@/i18n";
import type { LanguageCode } from "@/lib/languages";
import { isEmptyReading, paperDate, paperReading } from "@/lib/papers/check";
import type { Paper } from "@/lib/papers/schema";

/** A date as "18 Oct 2026" in the phone's language. */
export function shortDay(isoDay: string, lang: LanguageCode): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(new Date(y, m - 1, d));
}

/** "Test report · 18 Oct 2026", or "Paper added 12 Dec 2026" before it is read. */
export function paperTitle(paper: Paper, lang: LanguageCode): string {
  const kind = paper.kind ?? paperReading(paper)?.kind ?? null;
  const date = paperDate(paper);
  if (!kind) return t(lang, "pp.unnamed", { date: shortDay(new Date(paper.addedAt).toISOString().slice(0, 10), lang) });
  return date ? `${t(lang, `pp.kind.${kind}` as StringKey)} · ${shortDay(date, lang)}` : t(lang, `pp.kind.${kind}` as StringKey);
}

/** The status line, and whether it needs the family (amber). */
export function paperStatus(paper: Paper, live: boolean, lang: LanguageCode): { text: string; tone: "quiet" | "busy" | "check" | "bad" | "done" } {
  switch (paper.status) {
    case "waiting":
      return { text: t(lang, live ? "pp.status.waiting" : "pp.status.saved"), tone: "quiet" };
    case "reading":
      return { text: t(lang, "pp.status.reading"), tone: "busy" };
    case "failed":
      return { text: t(lang, "pp.status.failed"), tone: "bad" };
    case "confirmed":
      return { text: t(lang, "pp.status.confirmed"), tone: "done" };
    case "read": {
      const r = paperReading(paper);
      return r && isEmptyReading(r) ? { text: t(lang, "pp.status.nothing"), tone: "check" } : { text: t(lang, "pp.status.read"), tone: "check" };
    }
  }
}
