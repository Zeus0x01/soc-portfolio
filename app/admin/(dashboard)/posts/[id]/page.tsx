import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { PostEditor } from "@/components/admin/PostEditor";
import { getAdminPost, listAdminCategories } from "@/lib/cms/admin";

export const dynamic = "force-dynamic";

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const [post, categories] = await Promise.all([
    getAdminPost(id),
    listAdminCategories(),
  ]);

  if (!post) notFound();

  return (
    <AdminPage
      eyebrow="// notes"
      title={post.title}
      description={`/blog/${post.category_slug}/${post.slug}`}
      actions={
        <>
          <Link
            className="admin-btn"
            href={`/blog/${post.category_slug}/${post.slug}`}
            target="_blank"
            rel="noreferrer"
          >
            view public page ↗
          </Link>
          <Link className="admin-btn" href="/admin/posts">
            all notes
          </Link>
        </>
      }
    >
      <AdminFlash saved={query.saved === "1"} error={query.error} />
      <PostEditor
        post={post}
        categories={categories.map((category) => ({
          id: category.id,
          title: category.title,
          slug: category.slug,
        }))}
      />
    </AdminPage>
  );
}
