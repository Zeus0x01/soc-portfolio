import type { Metadata } from "next";
import { BlogIndex } from "@/components/blog/BlogIndex";
import {
  listPublicCategories,
  listPublicPosts,
  listPublicTags,
} from "@/lib/cms/public";
import { SITE_DESCRIPTION } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Technical notes on Windows investigations, detection engineering, threat hunting and DFIR.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const [posts, categories, tags] = await Promise.all([
    listPublicPosts(),
    listPublicCategories(),
    listPublicTags(),
  ]);

  return (
    <main className="page" id="main" data-page>
      <header className="page-head">
        <p className="eyebrow">{"// notes"}</p>
        <h1 className="page-head__title">Blog</h1>
        <p className="page-head__lede">{SITE_DESCRIPTION}</p>
        <p className="page-head__meta">
          {posts.length} {posts.length === 1 ? "article" : "articles"} ·{" "}
          {categories.length}{" "}
          {categories.length === 1 ? "category" : "categories"}
        </p>
      </header>

      <BlogIndex posts={posts} categories={categories} tags={tags} />
    </main>
  );
}
