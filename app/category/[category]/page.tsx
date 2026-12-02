import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/blog/PageHead";
import { PostList } from "@/components/blog/PostList";
import {
  getPublicCategory,
  listPublicCategories,
  postsInPublicCategory,
} from "@/lib/cms/public";

type Params = { category: string };

export const revalidate = 60;

export async function generateStaticParams(): Promise<Params[]> {
  const categories = await listPublicCategories();
  return categories.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { category } = await params;
  const meta = await getPublicCategory(category);
  if (!meta) return { title: "Not found" };

  return {
    title: meta.title,
    description: meta.description || undefined,
    alternates: { canonical: `/category/${category}` },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { category } = await params;
  const meta = await getPublicCategory(category);
  if (!meta) notFound();

  const posts = await postsInPublicCategory(category);

  return (
    <main className="page" id="main" data-page>
      <PageHead
        eyebrow="// category"
        title={meta.title}
        lede={meta.description || undefined}
        meta={`${posts.length} ${posts.length === 1 ? "article" : "articles"}`}
      />
      <PostList posts={posts} />
    </main>
  );
}
