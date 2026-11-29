import { z } from "zod";
import { LANGUAGE_CODES } from "@/lib/languages";
import { PlanSchema } from "@/lib/plan";
import { apiJson, readJson } from "@/lib/server/http";
import { revisePlan } from "@/lib/server/revise";
import { withSarvam } from "@/lib/server/route-helpers";

export const dynamic = "force-dynamic";

const Body = z.object({
  plan: PlanSchema,
  reply: z.string().trim().min(1).max(1000),
  replyEnglish: z.string().trim().max(1000),
  language: z.enum(LANGUAGE_CODES),
});

/**
 * Body: { plan, reply, replyEnglish, language }. Returns
 * { intent: confirm | change | reject | unclear, plan }.
 */
export async function POST(request: Request) {
  return withSarvam(
    request,
    1,
    async () => {
      const body = Body.safeParse(await readJson(request, 24_576));
      return body.success ? body.data : null;
    },
    async (key, body) => {
      const result = await revisePlan(key, body);
      if (result.changed.length > 0) console.info(`[revise] ${result.changed.length} change(s) applied`);
      return apiJson({ intent: result.intent, plan: result.plan });
    },
  );
}
