import { parseWav } from "@/lib/audio/wav";
import { isLanguageCode } from "@/lib/languages";
import { apiError, apiJson, readBody } from "@/lib/server/http";
import { withSarvam } from "@/lib/server/route-helpers";
import { transcribe } from "@/lib/server/sarvam";

export const dynamic = "force-dynamic";

// 31 seconds of 16 kHz mono 16-bit audio, plus the header.
const MAX_BYTES = 44 + 31 * 16_000 * 2;

/**
 * Body: raw WAV (16 kHz, mono, 16-bit), at most ~31 seconds.
 * Returns the mixed-language transcript and an English translation.
 */
export async function POST(request: Request) {
  if ((request.headers.get("content-type") ?? "").toLowerCase() !== "audio/wav") return apiError("bad_request");

  // ?lang=hi-IN: the health-history interview, which needs only the words as spoken
  // (one Sarvam call, with a language hint for speed). Otherwise two calls: the
  // transcript as spoken, and an English translation.
  const lang = new URL(request.url).searchParams.get("lang");
  if (lang !== null && !isLanguageCode(lang)) return apiError("bad_request");
  const hint = lang !== null && isLanguageCode(lang) ? lang : null;
  const fast = hint !== null;
  return withSarvam(
    request,
    fast ? 1 : 2,
    async () => {
      const wav = await readBody(request, MAX_BYTES);
      const info = parseWav(wav);
      return info && info.durationSec >= 0.5 && info.durationSec <= 31 ? wav : null;
    },
    async (key, wav) => {
      if (fast) {
        const spoken = await transcribe(key, wav, "codemix", hint);
        return apiJson({ transcript: spoken.transcript, english: "" });
      }
      const [spoken, english] = await Promise.all([transcribe(key, wav, "codemix"), transcribe(key, wav, "translate")]);
      return apiJson({ transcript: spoken.transcript, english: english.transcript });
    },
  );
}
