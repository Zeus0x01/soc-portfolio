import { attachDatabasePool } from "@vercel/functions";
import { Pool, type QueryResult, type QueryResultRow } from "pg";

/**
 * One pool per process. In development the module is re-evaluated on every
 * hot reload, so the pool is parked on globalThis to avoid leaking connections.
 */
const globalForDb = globalThis as unknown as {
  __socPool?: Pool;
  __socPoolAttached?: boolean;
};

function connectionString(): string {
  const raw = process.env.DATABASE_URL;

  if (!raw) {
    throw new Error(
      "DATABASE_URL is not set. Run `neon env pull` or add it to .env.local.",
    );
  }

  // pg treats `sslmode=require` as verify-full and warns about it; we set the
  // SSL options explicitly instead, so drop the libpq-only parameters.
  const url = new URL(raw);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("channel_binding");

  return url.toString();
}

const isBuild = process.env.NEXT_PHASE === "phase-production-build";

export const pool =
  globalForDb.__socPool ??
  new Pool({
    connectionString: connectionString(),
    ssl: { rejectUnauthorized: true },
    // Next prerenders pages in parallel workers. Keep each worker to one
    // connection so a build cannot exhaust the pooled Neon endpoint.
    max: isBuild ? 1 : 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: isBuild ? 60_000 : 10_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__socPool = pool;
}

// Vercel Fluid compute: release idle clients before the function freezes.
if (!globalForDb.__socPoolAttached) {
  attachDatabasePool(pool);
  globalForDb.__socPoolAttached = true;
}

export function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values: readonly unknown[] = [],
): Promise<QueryResult<T>> {
  return pool.query<T>(text, values as unknown[]);
}
