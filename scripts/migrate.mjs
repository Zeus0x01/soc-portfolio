import { readFile } from "node:fs/promises";
import { Client } from "pg";

const connectionString =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  console.error(
    "No DATABASE_URL_UNPOOLED or DATABASE_URL. Run `neon env pull` first.",
  );
  process.exit(1);
}

const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");

const url = new URL(connectionString);
url.searchParams.delete("sslmode");
url.searchParams.delete("channel_binding");

const client = new Client({
  connectionString: url.toString(),
  ssl: { rejectUnauthorized: true },
});

await client.connect();

try {
  await client.query("begin");
  await client.query(sql);
  await client.query("commit");
  console.log("schema applied");
} catch (error) {
  await client.query("rollback").catch(() => {});
  console.error("migration failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
