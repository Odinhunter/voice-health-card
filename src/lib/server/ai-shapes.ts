import "server-only";
import { z } from "zod";

/** Pieces shared by the extract and revise prompts: their JSON schemas and how replies are cleaned. */

/** A JSON-schema property that is a string or null. */
export const nullableString = { type: ["string", "null"] };

/** A quote from the transcript backing a value, as the AI returns it. */
export const quote = z.string().max(500).nullable();

/** Collapses whitespace and trims to `max` characters; empty becomes null. */
export function clean(text: string | null, max: number): string | null {
  const t = text?.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
}
