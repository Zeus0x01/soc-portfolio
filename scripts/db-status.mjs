import { Client } from "pg";

const raw = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const url = new URL(raw);
url.searchParams.delete("sslmode");
url.searchParams.delete("channel_binding");

const client = new Client({
  connectionString: url.toString(),
  ssl: { rejectUnauthorized: true },
});

await client.connect();
try {
  const tables = await client.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
  );
  console.log("tables:", tables.rows.map((r) => r.table_name).join(", "));
  const counts = await client.query(
    "select (select count(*) from posts)::int as posts, (select count(*) from categories)::int as categories, (select count(*) from profile)::int as profile",
  );
  console.log("counts:", JSON.stringify(counts.rows[0]));
} finally {
  await client.end();
}
