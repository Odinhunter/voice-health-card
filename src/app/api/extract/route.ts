import { z } from "zod";
import { LANGUAGE_CODES } from "@/lib/languages";
import { extractPlan } from "@/lib/server/extract";
import { apiError, apiJson, readJson } from "@/lib/server/http";
import { withSarvam } from "@/lib/server/route-helpers";

export const dynamic = "force-dynamic";

const Body = z.object({
  transcript: z.string().trim().min(1).max(2000),
  english: z.string().trim().max(2000),
  language: z.enum(LANGUAGE_CODES),
});

/** Body: { transcript, english, language }. Returns the verified plan. */
export async function POST(request: Request) {
  return withSarvam(request, 1, async (key) => {
    const body = Body.safeParse(await readJson(request, 16_384));
    if (!body.success) return apiError("bad_request");
    const result = await extractPlan(key, body.data);
    if (result.dropped.length > 0) {
      // Field names only, never patient content.
      console.info(`[extract] dropped unsupported values: ${result.dropped.join(", ")}`);
    }
    return apiJson({ plan: result.plan, isConsultation: result.isConsultation });
  });
}
