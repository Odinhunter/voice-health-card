import { z } from "zod";
import { LANGUAGE_CODES } from "@/lib/languages";
import { readJson } from "@/lib/server/http";
import { withSarvam } from "@/lib/server/route-helpers";
import { speak } from "@/lib/server/sarvam";

export const dynamic = "force-dynamic";

const Body = z.object({
  text: z.string().trim().min(1).max(900),
  language: z.enum(LANGUAGE_CODES),
});

/** Body: { text, language }. Returns spoken audio as MP3. */
export async function POST(request: Request) {
  return withSarvam(
    request,
    1,
    async () => {
      const body = Body.safeParse(await readJson(request, 8_192));
      return body.success ? body.data : null;
    },
    async (key, body) => {
      const mp3 = await speak(key, body.text, body.language);
      return new Response(mp3 as Uint8Array<ArrayBuffer>, {
        headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
      });
    },
  );
}
