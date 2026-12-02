import { query } from "@/lib/db";
import type {
  CategoryRow,
  CertificationRow,
  DashboardCounts,
  ExperienceRow,
  MediaRow,
  PostAdminRow,
  PostStatus,
  ProfileData,
  ProjectRow,
  SiteSettingsData,
  TagRow,
} from "./types";

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const { rows } = await query<DashboardCounts>(
    `
      select
        (select count(*) from posts)::int as posts,
        (select count(*) from posts where status = 'draft')::int as drafts,
        (select count(*) from posts where status = 'scheduled')::int as scheduled,
        (select count(*) from posts where status = 'published')::int as published,
        (select count(*) from categories)::int as categories,
        (select count(*) from tags)::int as tags,
        (select count(*) from media)::int as media,
        (select count(*) from projects)::int as projects
    `,
  );

  return (
    rows[0] ?? {
      posts: 0,
      drafts: 0,
      scheduled: 0,
      published: 0,
      categories: 0,
      tags: 0,
      media: 0,
      projects: 0,
    }
  );
}

export async function listAdminPosts(options?: {
  status?: PostStatus;
  search?: string;
}): Promise<PostAdminRow[]> {
  const status = options?.status ?? null;
  const search = options?.search?.trim() || null;

  const { rows } = await query<PostAdminRow>(
    `
      select
        p.id, p.category_id, c.slug as category_slug, c.title as category_title,
        p.slug, p.title, p.excerpt, p.body, p.dir, p.status,
        p.published_at::text as published_at,
        p.scheduled_for::text as scheduled_for,
        p.cover_image, p.seo_title, p.seo_description, p.reading_minutes,
        p.created_at::text as created_at, p.updated_at::text as updated_at,
        coalesce(
          array_agg(t.name order by t.name) filter (where t.id is not null),
          '{}'
        ) as tags
      from posts p
      join categories c on c.id = p.category_id
      left join post_tags pt on pt.post_id = p.id
      left join tags t on t.id = pt.tag_id
      where ($1::text is null or p.status = $1)
        and (
          $2::text is null
          or p.title ilike '%' || $2 || '%'
          or p.slug ilike '%' || $2 || '%'
          or c.title ilike '%' || $2 || '%'
        )
      group by p.id, c.slug, c.title
      order by p.updated_at desc
    `,
    [status, search],
  );

  return rows;
}

export async function getAdminPost(
  id: string,
): Promise<PostAdminRow | undefined> {
  const { rows } = await query<PostAdminRow>(
    `
      select
        p.id, p.category_id, c.slug as category_slug, c.title as category_title,
        p.slug, p.title, p.excerpt, p.body, p.dir, p.status,
        p.published_at::text as published_at,
        p.scheduled_for::text as scheduled_for,
        p.cover_image, p.seo_title, p.seo_description, p.reading_minutes,
        p.created_at::text as created_at, p.updated_at::text as updated_at,
        coalesce(
          array_agg(t.name order by t.name) filter (where t.id is not null),
          '{}'
        ) as tags
      from posts p
      join categories c on c.id = p.category_id
      left join post_tags pt on pt.post_id = p.id
      left join tags t on t.id = pt.tag_id
      where p.id = $1
      group by p.id, c.slug, c.title
    `,
    [id],
  );

  return rows[0];
}

export async function listAdminCategories(): Promise<CategoryRow[]> {
  const { rows } = await query<CategoryRow>(
    `
      select c.id, c.slug, c.title, c.description, c.accent, c.sort_order,
             c.created_at::text as created_at, c.updated_at::text as updated_at,
             count(p.id)::int as post_count
      from categories c
      left join posts p on p.category_id = c.id
      group by c.id
      order by c.sort_order asc, c.title asc
    `,
  );

  return rows;
}

export async function getAdminCategory(
  id: string,
): Promise<CategoryRow | undefined> {
  const { rows } = await query<CategoryRow>(
    `
      select c.id, c.slug, c.title, c.description, c.accent, c.sort_order,
             c.created_at::text as created_at, c.updated_at::text as updated_at,
             count(p.id)::int as post_count
      from categories c
      left join posts p on p.category_id = c.id
      where c.id = $1
      group by c.id
    `,
    [id],
  );

  return rows[0];
}

export async function listAdminTags(): Promise<TagRow[]> {
  const { rows } = await query<TagRow>(
    `
      select t.id, t.slug, t.name, t.created_at::text as created_at,
             count(pt.post_id)::int as post_count
      from tags t
      left join post_tags pt on pt.tag_id = t.id
      group by t.id
      order by t.name asc
    `,
  );

  return rows;
}

export async function getAdminTag(id: string): Promise<TagRow | undefined> {
  const { rows } = await query<TagRow>(
    `
      select t.id, t.slug, t.name, t.created_at::text as created_at,
             count(pt.post_id)::int as post_count
      from tags t
      left join post_tags pt on pt.tag_id = t.id
      where t.id = $1
      group by t.id
    `,
    [id],
  );

  return rows[0];
}

export async function listAdminProjects(): Promise<ProjectRow[]> {
  const { rows } = await query<ProjectRow>(
    `
      select id, slug, title, summary, body, tags, repo_url, demo_url, image,
             featured, sort_order, created_at::text as created_at,
             updated_at::text as updated_at
      from projects
      order by sort_order asc, created_at desc
    `,
  );

  return rows;
}

export async function getAdminProject(
  id: string,
): Promise<ProjectRow | undefined> {
  const { rows } = await query<ProjectRow>(
    `
      select id, slug, title, summary, body, tags, repo_url, demo_url, image,
             featured, sort_order, created_at::text as created_at,
             updated_at::text as updated_at
      from projects
      where id = $1
    `,
    [id],
  );

  return rows[0];
}

export async function listAdminExperience(): Promise<ExperienceRow[]> {
  const { rows } = await query<ExperienceRow>(
    `
      select id, period, role, org, points, sort_order,
             created_at::text as created_at, updated_at::text as updated_at
      from experience
      order by sort_order asc, created_at asc
    `,
  );

  return rows;
}

export async function getAdminExperience(
  id: string,
): Promise<ExperienceRow | undefined> {
  const { rows } = await query<ExperienceRow>(
    `
      select id, period, role, org, points, sort_order,
             created_at::text as created_at, updated_at::text as updated_at
      from experience
      where id = $1
    `,
    [id],
  );

  return rows[0];
}

export async function listAdminCertifications(): Promise<CertificationRow[]> {
  const { rows } = await query<CertificationRow>(
    `
      select id, name, issuer, year, kind, sort_order,
             created_at::text as created_at, updated_at::text as updated_at
      from certifications
      order by kind asc, sort_order asc, created_at asc
    `,
  );

  return rows;
}

export async function getAdminCertification(
  id: string,
): Promise<CertificationRow | undefined> {
  const { rows } = await query<CertificationRow>(
    `
      select id, name, issuer, year, kind, sort_order,
             created_at::text as created_at, updated_at::text as updated_at
      from certifications
      where id = $1
    `,
    [id],
  );

  return rows[0];
}

export async function getAdminProfile(): Promise<Partial<ProfileData>> {
  const { rows } = await query<{ data: Partial<ProfileData> | null }>(
    "select data from profile where id = 1",
  );

  return rows[0]?.data ?? {};
}

export async function getAdminSettings(): Promise<Partial<SiteSettingsData>> {
  const { rows } = await query<{ data: Partial<SiteSettingsData> | null }>(
    "select data from site_settings where id = 1",
  );

  return rows[0]?.data ?? {};
}

export async function listAdminMedia(): Promise<MediaRow[]> {
  const { rows } = await query<MediaRow>(
    `
      select id, path, url, mime, bytes::int as bytes, width, height, alt,
             created_at::text as created_at
      from media
      order by created_at desc
    `,
  );

  return rows;
}

export async function getAdminMedia(
  id: string,
): Promise<MediaRow | undefined> {
  const { rows } = await query<MediaRow>(
    `
      select id, path, url, mime, bytes::int as bytes, width, height, alt,
             created_at::text as created_at
      from media
      where id = $1
    `,
    [id],
  );

  return rows[0];
}
