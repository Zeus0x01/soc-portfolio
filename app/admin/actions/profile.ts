"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guard";
import { query } from "@/lib/db";
import { getAdminProfile } from "@/lib/cms/admin";
import { dbError, type ActionState } from "@/lib/cms/action-utils";
import { revalidatePublic } from "@/lib/cms/revalidate";
import type { ProfileData } from "@/lib/cms/types";
import {
  formObject,
  parseCommaList,
  parseLabNodes,
  parseLines,
  parsePairs,
  parseSkills,
  parseStats,
  profileSchema,
} from "@/lib/cms/validation";

export async function saveProfileAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const parsed = profileSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile." };
  }

  const input = parsed.data;

  try {
    const existing = await getAdminProfile();

    const data: ProfileData = {
      ...(existing as ProfileData),
      name: input.name,
      role: input.role,
      location: input.location,
      summary: input.summary,
      cv: {
        label: input.cv_label || "download cv",
        href: input.cv_href || "#",
      },
      links: parsePairs(input.links),
      about: {
        intro: parseLines(input.about_intro),
        approach: parseLines(input.about_approach),
        interests: parseLines(input.about_interests),
      },
      stats: parseStats(input.stats),
      skills: parseSkills(input.skills),
      lab: {
        intro: input.lab_intro,
        nodes: parseLabNodes(input.lab_nodes),
        stack: parseCommaList(input.lab_stack),
      },
      contact: {
        headline: input.contact_headline,
        body: input.contact_body,
        links: parsePairs(input.contact_links),
      },
    };

    await query("update profile set data = $1::jsonb where id = 1", [
      JSON.stringify(data),
    ]);
  } catch (error) {
    return { error: dbError(error) };
  }

  revalidatePublic();
  redirect("/admin/profile?saved=1");
}
