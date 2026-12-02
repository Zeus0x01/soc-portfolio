/**
 * Seeds the Neon Postgres CMS from the markdown files and the static profile.
 *
 * Safe by default: existing rows are left alone, so re-running it after the
 * CMS has been edited cannot overwrite an editor's work. Pass `--force` to
 * replace the seeded content.
 *
 *   npm run db:seed
 *   npm run db:seed -- --force
 */
import { Client } from "pg";
import { getNote, listAllPosts, listCategories } from "../lib/content";
import { profile } from "../lib/profile";
import { SITE_DESCRIPTION, SITE_NAME } from "../lib/site";
import { slugify } from "../lib/slug";

const force = process.argv.includes("--force");
const raw = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!raw) {
  throw new Error(
    "DATABASE_URL_UNPOOLED is not set. Run with --env-file=.env.local.",
  );
}

const url = new URL(raw);
url.searchParams.delete("sslmode");
url.searchParams.delete("channel_binding");

const client = new Client({
  connectionString: url.toString(),
  ssl: { rejectUnauthorized: true },
});

async function count(table: string): Promise<number> {
  const { rows } = await client.query<{ count: number }>(
    `select count(*)::int as count from ${table}`,
  );
  return rows[0]?.count ?? 0;
}

async function categoryId(slug: string): Promise<string> {
  const { rows } = await client.query<{ id: string }>(
    "select id from categories where slug = $1",
    [slug],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error(`Category ${slug} was not inserted`);
  return id;
}

async function tagId(name: string): Promise<string> {
  const slug = slugify(name);
  const { rows } = await client.query<{ id: string }>(
    `
      insert into tags (slug, name)
      values ($1, $2)
      on conflict (slug) do update set name = excluded.name
      returning id
    `,
    [slug, name],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error(`Tag ${name} was not inserted`);
  return id;
}

async function main(): Promise<void> {
  await client.connect();

  try {
    for (const category of listCategories()) {
      await client.query(
        `
          insert into categories (slug, title, description, accent, sort_order)
          values ($1, $2, $3, $4, $5)
          on conflict (slug) do nothing
        `,
        [
          category.slug,
          category.title,
          category.description,
          category.accent,
          category.order,
        ],
      );
    }

    for (const post of listAllPosts()) {
      const note = getNote(post.category, post.slug);
      if (!note) continue;

      const category = await categoryId(post.category);
      const inserted = await client.query<{ id: string }>(
        `
          insert into posts (
            category_id, slug, title, excerpt, body, dir, status,
            published_at, reading_minutes
          )
          values ($1, $2, $3, $4, $5, $6, 'published', $7, $8)
          on conflict (category_id, slug) do ${
            force
              ? `update set
                  title = excluded.title,
                  excerpt = excluded.excerpt,
                  body = excluded.body,
                  dir = excluded.dir,
                  status = excluded.status,
                  published_at = excluded.published_at,
                  reading_minutes = excluded.reading_minutes`
              : "nothing"
          }
          returning id
        `,
        [
          category,
          post.slug,
          post.title,
          post.note,
          note.body,
          post.dir,
          post.date,
          post.readingMinutes,
        ],
      );

      const postId =
        inserted.rows[0]?.id ??
        (
          await client.query<{ id: string }>(
            "select id from posts where category_id = $1 and slug = $2",
            [category, post.slug],
          )
        ).rows[0]?.id;

      if (!postId) continue;

      if (force) {
        await client.query("delete from post_tags where post_id = $1", [
          postId,
        ]);
      }

      for (const tag of post.tags) {
        const id = await tagId(tag);
        await client.query(
          "insert into post_tags (post_id, tag_id) values ($1, $2) on conflict do nothing",
          [postId, id],
        );
      }
    }

    const { projects, experience, certifications, training, ...profileData } =
      profile;

    await client.query(
      `
        update profile
        set data = $1::jsonb
        where id = 1 and ($2::boolean or data = '{}'::jsonb)
      `,
      [JSON.stringify(profileData), force],
    );

    const settings = {
      siteName: SITE_NAME,
      description: SITE_DESCRIPTION,
      footerNote: "built with Next.js · Neon",
      contactEmail: "",
    };

    await client.query(
      `
        update site_settings
        set data = $1::jsonb
        where id = 1 and ($2::boolean or data = '{}'::jsonb)
      `,
      [JSON.stringify(settings), force],
    );

    if (force || (await count("projects")) === 0) {
      if (force) await client.query("delete from projects");

      for (const [index, project] of projects.entries()) {
        await client.query(
          `
            insert into projects (
              slug, title, summary, body, tags, repo_url, demo_url, image,
              featured, sort_order
            )
            values ($1, $2, $3, '', $4, null, $5, $6, $7, $8)
            on conflict (slug) do nothing
          `,
          [
            slugify(project.title),
            project.title,
            project.summary,
            project.tags,
            project.href ?? null,
            project.image ?? null,
            project.featured ?? false,
            index,
          ],
        );
      }
    }

    if (force || (await count("experience")) === 0) {
      if (force) await client.query("delete from experience");

      for (const [index, item] of experience.entries()) {
        await client.query(
          `
            insert into experience (period, role, org, points, sort_order)
            values ($1, $2, $3, $4, $5)
          `,
          [item.period, item.role, item.org, item.points, index],
        );
      }
    }

    if (force || (await count("certifications")) === 0) {
      if (force) await client.query("delete from certifications");

      const rows = [
        ...certifications.map((item) => ({ ...item, kind: "certification" })),
        ...training.map((item) => ({ ...item, kind: "training" })),
      ];

      for (const [index, item] of rows.entries()) {
        await client.query(
          `
            insert into certifications (name, issuer, year, kind, sort_order)
            values ($1, $2, $3, $4, $5)
          `,
          [item.name, item.issuer, item.year, item.kind, index],
        );
      }
    }

    const summary = {
      categories: await count("categories"),
      posts: await count("posts"),
      tags: await count("tags"),
      post_tags: await count("post_tags"),
      projects: await count("projects"),
      experience: await count("experience"),
      certifications: await count("certifications"),
      media: await count("media"),
    };

    console.log("seed complete", summary);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
