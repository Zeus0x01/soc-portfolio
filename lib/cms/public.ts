import type { Category, PostMeta, TagCount } from "@/lib/content";
import { profile, type Profile } from "@/lib/profile";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { slugify } from "@/lib/slug";
import { query } from "@/lib/db";
import type {
  Accent,
  CertificationRow,
  Dir,
  ExperienceRow,
  ProfileData,
  ProjectRow,
  SiteSettingsData,
} from "./types";

type PublicPostRow = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  dir: Dir;
  reading_minutes: number;
  date: string;
  category_slug: string;
  category_title: string;
  category_accent: Accent;
  seo_title: string | null;
  seo_description: string | null;
  tags: string[] | null;
};

const PUBLIC_POST_WHERE = `
  (
    (p.status = 'published' and p.published_at is not null and p.published_at <= now())
    or
    (p.status = 'scheduled' and p.scheduled_for is not null and p.scheduled_for <= now())
  )
`;

const PUBLIC_POST_SELECT = `
  p.slug,
  p.title,
  p.excerpt,
  p.body,
  p.dir,
  p.reading_minutes,
  coalesce(p.published_at, p.scheduled_for)::text as date,
  c.slug as category_slug,
  c.title as category_title,
  c.accent as category_accent,
  p.seo_title,
  p.seo_description,
  coalesce(
    array_agg(t.name order by t.name) filter (where t.id is not null),
    '{}'
  ) as tags
`;

function toPostMeta(row: PublicPostRow): PostMeta {
  return {
    category: row.category_slug,
    slug: row.slug,
    title: row.title,
    date: row.date,
    tags: row.tags ?? [],
    note: row.excerpt,
    order: 0,
    sha256: "",
    ext: "md",
    dir: row.dir,
    readingMinutes: row.reading_minutes,
    categoryTitle: row.category_title,
    categoryAccent: row.category_accent,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
  };
}

/** Every published (or scheduled and due) post, newest first. */
export async function listPublicPosts(): Promise<PostMeta[]> {
  const { rows } = await query<PublicPostRow>(
    `
      select ${PUBLIC_POST_SELECT}
      from posts p
      join categories c on c.id = p.category_id
      left join post_tags pt on pt.post_id = p.id
      left join tags t on t.id = pt.tag_id
      where ${PUBLIC_POST_WHERE}
      group by p.id, c.slug, c.title, c.accent
      order by coalesce(p.published_at, p.scheduled_for) desc, p.title asc
    `,
  );

  return rows.map(toPostMeta);
}

export async function getPublicNote(
  categorySlug: string,
  postSlug: string,
): Promise<{ meta: PostMeta; body: string } | undefined> {
  const { rows } = await query<PublicPostRow>(
    `
      select ${PUBLIC_POST_SELECT}
      from posts p
      join categories c on c.id = p.category_id
      left join post_tags pt on pt.post_id = p.id
      left join tags t on t.id = pt.tag_id
      where c.slug = $1 and p.slug = $2 and ${PUBLIC_POST_WHERE}
      group by p.id, c.slug, c.title, c.accent
      limit 1
    `,
    [categorySlug, postSlug],
  );

  const row = rows[0];
  if (!row) return undefined;

  return { meta: toPostMeta(row), body: row.body };
}

export async function listPublicCategories(): Promise<Category[]> {
  const { rows } = await query<{
    slug: string;
    title: string;
    description: string;
    accent: Accent;
    sort_order: number;
  }>(
    `
      select c.slug, c.title, c.description, c.accent, c.sort_order
      from categories c
      join posts p on p.category_id = c.id
      where ${PUBLIC_POST_WHERE}
      group by c.id
      having count(p.id) > 0
      order by c.sort_order asc, c.title asc
    `,
  );

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    description: row.description,
    accent: row.accent,
    order: row.sort_order,
  }));
}

export async function listPublicTags(): Promise<TagCount[]> {
  const { rows } = await query<{
    tag: string;
    slug: string;
    count: number;
  }>(
    `
      select t.name as tag, t.slug, count(distinct p.id)::int as count
      from tags t
      join post_tags pt on pt.tag_id = t.id
      join posts p on p.id = pt.post_id
      where ${PUBLIC_POST_WHERE}
      group by t.id
      having count(distinct p.id) > 0
      order by count desc, t.name asc
    `,
  );

  return rows;
}

export async function getPublicCategory(
  categorySlug: string,
): Promise<Category | undefined> {
  const categories = await listPublicCategories();
  return categories.find((category) => category.slug === categorySlug);
}

export async function postsInPublicCategory(
  categorySlug: string,
): Promise<PostMeta[]> {
  const posts = await listPublicPosts();
  return posts.filter((post) => post.category === categorySlug);
}

export async function postsWithPublicTag(tagSlug: string): Promise<PostMeta[]> {
  const posts = await listPublicPosts();
  return posts.filter((post) =>
    post.tags.some((tag) => slugify(tag) === tagSlug),
  );
}

export async function getAdjacentPublicPosts(
  categorySlug: string,
  postSlug: string,
): Promise<{ prev?: PostMeta; next?: PostMeta }> {
  const posts = await listPublicPosts();
  const index = posts.findIndex(
    (post) => post.category === categorySlug && post.slug === postSlug,
  );
  if (index === -1) return {};

  return { prev: posts[index - 1], next: posts[index + 1] };
}

export async function getRelatedPublicPosts(
  categorySlug: string,
  postSlug: string,
  limit = 3,
): Promise<PostMeta[]> {
  const posts = await listPublicPosts();
  const self = posts.find(
    (post) => post.category === categorySlug && post.slug === postSlug,
  );
  if (!self) return [];

  const tags = new Set(self.tags);

  return posts
    .filter((post) => post !== self)
    .map((post) => ({
      post,
      score:
        (post.category === self.category ? 2 : 0) +
        post.tags.filter((tag) => tags.has(tag)).length,
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.post.date < b.post.date ? 1 : a.post.date > b.post.date ? -1 : 0),
    )
    .slice(0, limit)
    .map((entry) => entry.post);
}

export async function getPublicProfile(): Promise<Profile> {
  const [profileResult, projectsResult, experienceResult, certsResult] =
    await Promise.all([
      query<{ data: Partial<ProfileData> | null }>(
        "select data from profile where id = 1",
      ),
      query<ProjectRow>(
        `
          select id, slug, title, summary, body, tags, repo_url, demo_url,
                 image, featured, sort_order, created_at::text, updated_at::text
          from projects
          order by sort_order asc, created_at desc
        `,
      ),
      query<ExperienceRow>(
        `
          select id, period, role, org, points, sort_order,
                 created_at::text, updated_at::text
          from experience
          order by sort_order asc, created_at asc
        `,
      ),
      query<CertificationRow>(
        `
          select id, name, issuer, year, kind, sort_order,
                 created_at::text, updated_at::text
          from certifications
          order by sort_order asc, created_at asc
        `,
      ),
    ]);

  const data = profileResult.rows[0]?.data ?? {};
  const base = { ...profile, ...data } as Profile;

  return {
    ...base,
    projects: projectsResult.rows.map((row) => ({
      title: row.title,
      summary: row.summary,
      tags: row.tags,
      href: row.demo_url ?? row.repo_url ?? undefined,
      image: row.image ?? undefined,
      featured: row.featured,
    })),
    experience: experienceResult.rows.map((row) => ({
      period: row.period,
      role: row.role,
      org: row.org,
      points: row.points,
    })),
    certifications: certsResult.rows
      .filter((row) => row.kind === "certification")
      .map((row) => ({
        name: row.name,
        issuer: row.issuer,
        year: row.year,
      })),
    training: certsResult.rows
      .filter((row) => row.kind === "training")
      .map((row) => ({
        name: row.name,
        issuer: row.issuer,
        year: row.year,
      })),
  };
}

export async function getPublicSiteSettings(): Promise<SiteSettingsData> {
  const { rows } = await query<{ data: Partial<SiteSettingsData> | null }>(
    "select data from site_settings where id = 1",
  );

  const data = rows[0]?.data ?? {};

  return {
    siteName: data.siteName ?? SITE_NAME,
    description: data.description ?? SITE_DESCRIPTION,
    footerNote: data.footerNote ?? "built with Next.js · Neon",
    contactEmail: data.contactEmail ?? "",
  };
}
