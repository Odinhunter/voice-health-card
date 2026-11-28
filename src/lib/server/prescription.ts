import "server-only";
import { z } from "zod";
import type { PhotoMedicine } from "@/lib/prescription";
import { askAboutImage, SarvamError } from "./sarvam";

const PROMPT = `This is a photo of a doctor's prescription from India. Read only the medicines written on it.
Return JSON only, no other text, in this shape:
{"medicines":[{"name":"exactly as written, in English letters","strength":"e.g. 500 mg or 250/5, or null","dose":"amount per dose, e.g. 4 ml or 2 tab, or null","frequency":"as written, e.g. TDS, 1-0-1, Q6H, x3, SOS, or null","duration":"as written, e.g. 5d, 1 month, or null"}],"diagnosis":"as written, in English, or null"}
Copy names letter for letter. Never add a medicine that is not written. If the image is not a prescription, return {"medicines":[],"diagnosis":null}.`;

const text = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null), z.string().nullable());

const Reading = z.object({
  medicines: z
    .array(
      z.object({
        name: text(80),
        strength: text(40),
        dose: text(40),
        frequency: text(60),
        duration: text(40),
      }),
    )
    .max(15),
  diagnosis: text(200),
});

/** JPEG files start with FF D8 FF. Anything else is rejected before upload. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function readPrescription(key: string, jpeg: Uint8Array): Promise<{ medicines: PhotoMedicine[]; diagnosis: string | null }> {
  const answer = await askAboutImage(key, jpeg, PROMPT);
  const match = answer.match(/\{[\s\S]*\}/);
  let raw: unknown;
  try {
    raw = match ? JSON.parse(match[0]) : null;
  } catch {
    throw new SarvamError("upstream", 200);
  }
  const parsed = Reading.safeParse(raw);
  if (!parsed.success) throw new SarvamError("upstream", 200);
  return {
    medicines: parsed.data.medicines.filter((m): m is PhotoMedicine => !!m.name),
    diagnosis: parsed.data.diagnosis,
  };
}
