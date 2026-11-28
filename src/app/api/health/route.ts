import { NextResponse } from "next/server";

// Used by the Docker healthcheck. No details, no dependencies.
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
