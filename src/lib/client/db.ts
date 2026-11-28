import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { isLanguageCode } from "@/lib/languages";
import { PlanSchema } from "@/lib/plan";
import { DEFAULT_SETTINGS, PatientSchema, type DoseTaken, type Settings, type Visit } from "@/lib/types";

/**
 * Everything the app remembers lives here, in the browser on this device.
 * If the browser blocks storage (private mode, some iPhone settings), the app
 * keeps working from memory for the session instead of failing.
 */

interface Schema extends DBSchema {
  kv: { key: string; value: unknown };
  visits: { key: string; value: Visit };
  doses: { key: string; value: DoseTaken };
  tts: { key: string; value: { audio: ArrayBuffer; type: string; savedAt: number } };
}

type Store = "kv" | "visits" | "doses" | "tts";

let dbPromise: Promise<IDBPDatabase<Schema> | null> | null = null;
const memory: Record<Store, Map<string, unknown>> = {
  kv: new Map(),
  visits: new Map(),
  doses: new Map(),
  tts: new Map(),
};

function db(): Promise<IDBPDatabase<Schema> | null> {
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        if (typeof indexedDB === "undefined") return null;
        const opened = await openDB<Schema>("voice-health-card", 1, {
          upgrade(database) {
            database.createObjectStore("kv");
            database.createObjectStore("visits", { keyPath: "id" });
            database.createObjectStore("doses", { keyPath: "key" });
            database.createObjectStore("tts");
          },
        });
        // Ask the browser not to clear our data under storage pressure.
        void navigator.storage?.persist?.().catch(() => undefined);
        return opened;
      } catch {
        return null;
      }
    })();
  }
  return dbPromise;
}

async function getAll<T>(store: "visits" | "doses"): Promise<T[]> {
  const d = await db();
  if (!d) return [...memory[store].values()] as T[];
  try {
    return (await d.getAll(store)) as T[];
  } catch {
    return [...memory[store].values()] as T[];
  }
}

async function put(store: Store, value: unknown, key?: string): Promise<void> {
  const d = await db();
  const memKey = key ?? (value as { id?: string; key?: string }).id ?? (value as { key: string }).key;
  memory[store].set(memKey, value);
  if (!d) return;
  try {
    if (store === "kv" || store === "tts") await d.put(store, value as never, key);
    else await d.put(store, value as never);
  } catch {
    // Keep the in-memory copy.
  }
}

export async function loadSettings(): Promise<Settings> {
  const d = await db();
  let raw: unknown = memory.kv.get("settings");
  if (d) {
    try {
      raw = (await d.get("kv", "settings")) ?? raw;
    } catch {
      // fall back to memory
    }
  }
  const s = (raw ?? {}) as Partial<Settings>;
  return {
    language: isLanguageCode(s.language) ? s.language : null,
    meals: s.meals && typeof s.meals.breakfast === "number" ? s.meals : DEFAULT_SETTINGS.meals,
    seeded: s.seeded === true,
    patient: PatientSchema.nullable().catch(null).parse(s.patient ?? null),
  };
}

export const saveSettings = (settings: Settings) => put("kv", settings, "settings");

/** Loads visits, skipping any record that does not match the expected shape. */
export async function loadVisits(): Promise<Visit[]> {
  const all = await getAll<Visit>("visits");
  return all
    .filter((v) => typeof v?.id === "string" && typeof v.createdAt === "number" && PlanSchema.safeParse(v.plan).success)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export const saveVisit = (visit: Visit) => put("visits", visit);

export const loadDoses = () => getAll<DoseTaken>("doses");
export const saveDose = (dose: DoseTaken) => put("doses", dose);

export async function getCachedSpeech(key: string): Promise<Blob | null> {
  const d = await db();
  const fromMemory = memory.tts.get(key) as { audio: ArrayBuffer; type: string } | undefined;
  let hit = fromMemory;
  if (!hit && d) {
    try {
      hit = await d.get("tts", key);
    } catch {
      // ignore
    }
  }
  return hit ? new Blob([hit.audio], { type: hit.type }) : null;
}

export async function cacheSpeech(key: string, blob: Blob): Promise<void> {
  await put("tts", { audio: await blob.arrayBuffer(), type: blob.type, savedAt: Date.now() }, key);
}

export async function clearAll(): Promise<void> {
  for (const m of Object.values(memory)) m.clear();
  const d = await db();
  if (!d) return;
  try {
    await Promise.all((["kv", "visits", "doses", "tts"] as const).map((s) => d.clear(s)));
  } catch {
    // ignore
  }
}
