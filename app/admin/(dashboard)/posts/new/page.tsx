import Link from "next/link";
import { AdminPage } from "@/components/admin/AdminPage";
import { PostEditor } from "@/components/admin/PostEditor";
import { listAdminCategories } from "@/lib/cms/admin";

export const dynamic = "force-dynamic";

export default async function NewPostPage() {
  const categories = await listAdminCategories();

  return (
    <AdminPage
      eyebrow="// notes"
      title="new note"
      description="Write in markdown. The editor highlights syntax, shows a live preview and builds the table of contents as you type."
      actions={
        <Link className="admin-btn" href="/admin/posts">
          back to notes
        </Link>
      }
    >
      <PostEditor
        categories={categories.map((category) => ({
          id: category.id,
          title: category.title,
          slug: category.slug,
        }))}
      />
    </AdminPage>
  );
}
