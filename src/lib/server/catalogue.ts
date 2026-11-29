import "server-only";
import { buildCatalogue, matchMedicine, type CatalogueEntry } from "@/lib/medicine-match";
import type { Matcher } from "@/lib/medicine-resolve";
import data from "./medicines.json";

/**
 * The list of about 2,000 common Indian medicines, indexed once when the
 * server starts (a few milliseconds). Server-only, so it never reaches the
 * browser. Built by scripts/build-medicines.ts; see the source note there.
 */
const catalogue = buildCatalogue(data.medicines as CatalogueEntry[]);

export const matchFromList: Matcher = (name, categories) => matchMedicine(catalogue, name, categories);
