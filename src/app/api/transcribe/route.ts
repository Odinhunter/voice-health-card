import { parseWav } from "@/lib/audio/wav";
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

  // Two Sarvam calls: the transcript as spoken, and an English translation.
  return withSarvam(request, 2, async (key) => {
    const wav = await readBody(request, MAX_BYTES);
    const info = parseWav(wav);
    if (!info || info.durationSec < 0.5 || info.durationSec > 31) return apiError("bad_request");

    const [spoken, english] = await Promise.all([transcribe(key, wav, "codemix"), transcribe(key, wav, "translate")]);
    return apiJson({
      transcript: spoken.transcript,
      english: english.transcript,
      languageCode: spoken.languageCode,
      languageProbability: spoken.languageProbability,
      durationSec: info.durationSec,
    });
  });
}
