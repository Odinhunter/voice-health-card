import { apiError, apiJson, readBody } from "@/lib/server/http";
import { isJpeg, readPrescription } from "@/lib/server/prescription";
import { withSarvam } from "@/lib/server/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The browser shrinks photos to about 1600 px before upload, well under this.
const MAX_BYTES = 4 * 1024 * 1024;

/** Body: a JPEG photo of a prescription. Returns the medicines written on it. */
export async function POST(request: Request) {
  if ((request.headers.get("content-type") ?? "").toLowerCase() !== "image/jpeg") return apiError("bad_request");
  return withSarvam(
    request,
    1,
    async () => {
      const jpeg = await readBody(request, MAX_BYTES);
      return isJpeg(jpeg) ? jpeg : null;
    },
    async (key, jpeg) => apiJson(await readPrescription(key, jpeg)),
  );
}
