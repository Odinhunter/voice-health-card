import { NextResponse } from "next/server";
import { isSarvamConfigured } from "@/lib/server/config";

// Tells the app whether live AI is available. It reports only true or false,
// never the key or any part of it.
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    { sarvam: isSarvamConfigured() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
