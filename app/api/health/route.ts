import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Liveness probe for the Neon Postgres connection.
 * Returns timing only — never schema or credentials.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    const result = await query<{ version: string; now: string }>(
      "select version() as version, now()::text as now",
    );
    const row = result.rows[0];

    return NextResponse.json({
      ok: true,
      service: "postgres",
      latencyMs: Date.now() - startedAt,
      server: row?.version.split(" ").slice(0, 2).join(" "),
      time: row?.now,
    });
  } catch (error) {
    console.error("health: postgres unavailable", error);

    return NextResponse.json(
      { ok: false, service: "postgres", error: "database unavailable" },
      { status: 503 },
    );
  }
}
