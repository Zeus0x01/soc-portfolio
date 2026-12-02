import { getPublicNote, listPublicPosts } from "@/lib/cms/public";
import { plainText } from "@/lib/text";

export const revalidate = 60;

/**
 * Body text for client-side search. Kept out of the page payload so a long
 * archive does not ship every article to the browser on first load.
 */
export async function GET() {
  const posts = await listPublicPosts();

  const index = await Promise.all(
    posts.map(async (post) => {
      const note = await getPublicNote(post.category, post.slug);
      return {
        key: `${post.category}/${post.slug}`,
        text: plainText(note?.body ?? "").slice(0, 6000),
      };
    }),
  );

  return Response.json(index, {
    headers: { "cache-control": "public, max-age=3600" },
  });
}
