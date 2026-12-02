import type { Profile } from "@/lib/profile";

export const ACCENTS = ["orange", "blue", "green", "red", "slate"] as const;
export type Accent = (typeof ACCENTS)[number];

export const DIRECTIONS = ["auto", "ltr", "rtl"] as const;
export type Dir = (typeof DIRECTIONS)[number];

export const POST_STATUSES = ["draft", "published", "scheduled"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const CERT_KINDS = ["certification", "training"] as const;
export type CertKind = (typeof CERT_KINDS)[number];

export type CategoryRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  accent: Accent;
  sort_order: number;
  post_count: number;
  created_at: string;
  updated_at: string;
};

export type TagRow = {
  id: string;
  slug: string;
  name: string;
  post_count: number;
  created_at: string;
};

export type PostAdminRow = {
  id: string;
  category_id: string;
  category_slug: string;
  category_title: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  dir: Dir;
  status: PostStatus;
  published_at: string | null;
  scheduled_for: string | null;
  cover_image: string | null;
  seo_title: string | null;
  seo_description: string | null;
  reading_minutes: number;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type ProjectRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  repo_url: string | null;
  demo_url: string | null;
  image: string | null;
  featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ExperienceRow = {
  id: string;
  period: string;
  role: string;
  org: string;
  points: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type CertificationRow = {
  id: string;
  name: string;
  issuer: string;
  year: string;
  kind: CertKind;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type MediaRow = {
  id: string;
  path: string;
  url: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  created_at: string;
};

/**
 * The profile singleton holds the parts of the profile that are not backed by
 * their own tables. Projects, experience and certifications are joined in at
 * read time from their tables.
 */
export type ProfileData = Omit<
  Profile,
  "projects" | "experience" | "certifications" | "training"
>;

export type SiteSettingsData = {
  siteName: string;
  description: string;
  footerNote: string;
  contactEmail: string;
};

export type DashboardCounts = {
  posts: number;
  drafts: number;
  scheduled: number;
  published: number;
  categories: number;
  tags: number;
  media: number;
  projects: number;
};
