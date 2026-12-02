import { createRealtime } from "@neon/realtime/server";

const secret = process.env.NEON_REALTIME_SECRET;

if (!secret) {
  throw new Error("NEON_REALTIME_SECRET is not set. Run `neon env pull`.");
}

const database = process.env.DATABASE_URL
  ? new URL(process.env.DATABASE_URL).pathname.replace(/^\//, "")
  : "neondb";

/**
 * Server-only Realtime instance. Sealed queries are bearer capabilities, so
 * they must only be minted for an authenticated caller.
 */
export const realtime = createRealtime({ secret, db: database });
