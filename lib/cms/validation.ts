import { z } from "zod";
import { readingTime } from "@/lib/text";
import type { LabNode, ProfileLink, SkillGroup, Stat } from "@/lib/profile";
import {
  ACCENTS,
  CERT_KINDS,
  DIRECTIONS,
  POST_STATUSES,
} from "./types";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || null);

const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .transform((value) => value || null);

const sortOrder = z.coerce.number().int().min(0).max(9999).default(0);

export const categorySchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Title is required.").max(120),
  slug: z.string().trim().max(200).optional(),
  description: z.string().trim().max(500).default(""),
  accent: z.enum(ACCENTS),
  sort_order: sortOrder,
});

export const tagSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Name is required.").max(80),
  slug: z.string().trim().max(120).optional(),
});

export const postSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Title is required.").max(200),
  slug: z.string().trim().max(200).optional(),
  excerpt: z.string().trim().max(600).default(""),
  body: z.string().default(""),
  category_id: z.string().uuid("Pick a category."),
  tags: z.string().default(""),
  cover_image: optionalUrl,
  seo_title: optionalText(200),
  seo_description: optionalText(600),
  dir: z.enum(DIRECTIONS),
  status: z.enum(POST_STATUSES),
  published_at: z.string().optional(),
  scheduled_for: z.string().optional(),
});

export const projectSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Title is required.").max(160),
  slug: z.string().trim().max(200).optional(),
  summary: z.string().trim().max(600).default(""),
  body: z.string().default(""),
  tags: z.string().default(""),
  repo_url: optionalUrl,
  demo_url: optionalUrl,
  image: optionalUrl,
  featured: z.coerce.boolean().default(false),
  sort_order: sortOrder,
});

export const experienceSchema = z.object({
  id: z.string().optional(),
  period: z.string().trim().min(1, "Period is required.").max(80),
  role: z.string().trim().min(1, "Role is required.").max(160),
  org: z.string().trim().min(1, "Organisation is required.").max(160),
  points: z.string().default(""),
  sort_order: sortOrder,
});

export const certificationSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Name is required.").max(200),
  issuer: z.string().trim().min(1, "Issuer is required.").max(160),
  year: z.string().trim().min(1, "Year is required.").max(20),
  kind: z.enum(CERT_KINDS),
  sort_order: sortOrder,
});

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  role: z.string().trim().max(200).default(""),
  location: z.string().trim().max(120).default(""),
  summary: z.string().trim().max(600).default(""),
  cv_label: z.string().trim().max(80).default("download cv"),
  cv_href: z.string().trim().max(2048).default("#"),
  links: z.string().default(""),
  about_intro: z.string().default(""),
  about_approach: z.string().default(""),
  about_interests: z.string().default(""),
  stats: z.string().default(""),
  skills: z.string().default(""),
  lab_intro: z.string().trim().max(1000).default(""),
  lab_nodes: z.string().default(""),
  lab_stack: z.string().default(""),
  contact_headline: z.string().trim().max(200).default(""),
  contact_body: z.string().trim().max(1000).default(""),
  contact_links: z.string().default(""),
});

export const settingsSchema = z.object({
  siteName: z.string().trim().min(1, "Site name is required.").max(120),
  description: z.string().trim().max(600).default(""),
  footerNote: z.string().trim().max(200).default(""),
  contactEmail: z.string().trim().max(200).default(""),
});

export type CategoryInput = z.infer<typeof categorySchema>;
export type TagInput = z.infer<typeof tagSchema>;
export type PostInput = z.infer<typeof postSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type CertificationInput = z.infer<typeof certificationSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;

/** FormData -> plain object, dropping File values. */
export function formObject(formData: FormData): Record<string, string> {
  const data: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") data[key] = value;
  }
  return data;
}

export function parseLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseCommaList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parsePairs(value: string): ProfileLink[] {
  return parseLines(value)
    .map((line) => {
      const [label, ...rest] = line.split("|");
      return {
        label: label?.trim() ?? "",
        href: rest.join("|").trim(),
      };
    })
    .filter((pair) => pair.label !== "" && pair.href !== "");
}

export function parseStats(value: string): Stat[] {
  return parseLines(value)
    .map((line) => {
      const [statValue, ...rest] = line.split("|");
      return {
        value: statValue?.trim() ?? "",
        label: rest.join("|").trim(),
      };
    })
    .filter((stat) => stat.value !== "" && stat.label !== "");
}

export function parseSkills(value: string): SkillGroup[] {
  return parseLines(value)
    .map((line) => {
      const index = line.indexOf(":");
      const title = index === -1 ? line.trim() : line.slice(0, index).trim();
      const items =
        index === -1
          ? []
          : line
              .slice(index + 1)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
      return { title, items };
    })
    .filter((group) => group.title !== "" && group.items.length > 0);
}

export function parseLabNodes(value: string): LabNode[] {
  return parseLines(value)
    .map((line) => {
      const [label, ...rest] = line.split("|");
      return {
        label: label?.trim() ?? "",
        detail: rest.join("|").trim(),
      };
    })
    .filter((node) => node.label !== "" && node.detail !== "");
}

export function formatPairs(pairs: ProfileLink[]): string {
  return pairs.map((pair) => `${pair.label} | ${pair.href}`).join("\n");
}

export function formatStats(stats: Stat[]): string {
  return stats.map((stat) => `${stat.value} | ${stat.label}`).join("\n");
}

export function formatSkills(skills: SkillGroup[]): string {
  return skills.map((skill) => `${skill.title}: ${skill.items.join(", ")}`).join("\n");
}

export function formatLabNodes(nodes: LabNode[]): string {
  return nodes.map((node) => `${node.label} | ${node.detail}`).join("\n");
}

export function resolveSlug(input: string | undefined, fallback: string): string {
  const raw = input?.trim();
  if (raw) return slugify(raw);
  return slugify(fallback);
}

export function slugify(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/['"’‘]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function toIsoOrNull(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toDateTimeInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function postReadingMinutes(body: string): number {
  return readingTime(body);
}
