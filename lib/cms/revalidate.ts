import { revalidatePath } from "next/cache";

/**
 * One write invalidates every public surface. The site is small enough that a
 * broad revalidation is cheaper than tracking each category/tag path, and it
 * guarantees a published change is visible immediately.
 */
export function revalidatePublic(): void {
  revalidatePath("/", "layout");
  revalidatePath("/blog");
  revalidatePath("/search-index.json");
  revalidatePath("/sitemap.xml");
}
