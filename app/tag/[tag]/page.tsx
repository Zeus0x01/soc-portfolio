import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/blog/PageHead";
import { PostList } from "@/components/blog/PostList";
import { listPublicTags, postsWithPublicTag } from "@/lib/cms/public";

type Params = { tag: string };

export const revalidate = 60;

export async function generateStaticParams(): Promise<Params[]> {
  const tags = await listPublicTags();
  return tags.map((tag) => ({ tag: tag.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { tag } = await params;
  const tags = await listPublicTags();
  const match = tags.find((item) => item.slug === tag);
  if (!match) return { title: "Not found" };

  return {
    title: `#${match.tag}`,
    description: `Articles tagged ${match.tag}.`,
    alternates: { canonical: `/tag/${tag}` },
  };
}

export default async function TagPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { tag } = await params;
  const tags = await listPublicTags();
  const match = tags.find((item) => item.slug === tag);
  if (!match) notFound();

  const posts = await postsWithPublicTag(tag);

  return (
    <main className="page" id="main" data-page>
      <PageHead
        eyebrow="// tag"
        title={`#${match.tag}`}
        meta={`${posts.length} ${posts.length === 1 ? "article" : "articles"}`}
      />
      <PostList posts={posts} />
    </main>
  );
}
