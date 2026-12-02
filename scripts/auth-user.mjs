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
  const result = await client.query(
    'select id, email, role, "emailVerified" from neon_auth."user" order by "createdAt"',
  );
  console.log(JSON.stringify(result.rows, null, 2));
} finally {
  await client.end();
}
