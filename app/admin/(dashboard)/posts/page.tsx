import Link from "next/link";
import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deletePostAction, setPostStatusAction } from "@/app/admin/actions/posts";
import { listAdminPosts } from "@/lib/cms/admin";
import { formatDate } from "@/lib/format";
import type { PostStatus } from "@/lib/cms/types";

export const dynamic = "force-dynamic";

type Search = {
  status?: string | string[];
  q?: string | string[];
  saved?: string | string[];
  deleted?: string | string[];
  updated?: string | string[];
  error?: string | string[];
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const search = await searchParams;
  const rawStatus = first(search.status);
  const q = first(search.q);
  const status = (["draft", "published", "scheduled"] as const).includes(
    rawStatus as PostStatus,
  )
    ? (rawStatus as PostStatus)
    : undefined;

  const posts = await listAdminPosts({ status, search: q });

  const filterLink = (value?: PostStatus) => {
    const params = new URLSearchParams();
    if (value) params.set("status", value);
    if (q) params.set("q", q);
    const query = params.toString();
    return query ? `/admin/posts?${query}` : "/admin/posts";
  };

  return (
    <AdminPage
      eyebrow="// notes"
      title="notes"
      description="Drafts, scheduled posts and published articles. Publishing here updates the public site immediately."
      actions={
        <Link className="admin-btn admin-btn--primary" href="/admin/posts/new">
          new note
        </Link>
      }
    >
      <AdminFlash
        saved={first(search.saved) === "1" || first(search.updated) === "1"}
        deleted={first(search.deleted) === "1"}
        error={first(search.error) || undefined}
      />

      <div className="admin-card">
        <div className="admin-actions" style={{ marginBottom: "0.7rem" }}>
          <Link
            className="admin-btn admin-btn--sm"
            href={filterLink()}
            aria-current={!status ? "page" : undefined}
          >
            all
          </Link>
          <Link
            className="admin-btn admin-btn--sm"
            href={filterLink("published")}
            aria-current={status === "published" ? "page" : undefined}
          >
            published
          </Link>
          <Link
            className="admin-btn admin-btn--sm"
            href={filterLink("draft")}
            aria-current={status === "draft" ? "page" : undefined}
          >
            drafts
          </Link>
          <Link
            className="admin-btn admin-btn--sm"
            href={filterLink("scheduled")}
            aria-current={status === "scheduled" ? "page" : undefined}
          >
            scheduled
          </Link>
        </div>

        <form method="get" className="admin-actions" role="search">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <input
            className="admin-field__input"
            name="q"
            defaultValue={q}
            placeholder="search title, slug or category"
            aria-label="Search notes"
            style={{ maxWidth: "320px" }}
          />
          <button className="admin-btn admin-btn--sm" type="submit">
            search
          </button>
          {q ? (
            <Link className="admin-btn admin-btn--sm admin-btn--ghost" href="/admin/posts">
              clear
            </Link>
          ) : null}
        </form>
      </div>

      {posts.length === 0 ? (
        <p className="admin-empty">No notes match this filter.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>note</th>
                <th>category</th>
                <th>status</th>
                <th>updated</th>
                <th>actions</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id}>
                  <td>
                    <div className="admin-table__title">
                      <strong>
                        <Link href={`/admin/posts/${post.id}`}>{post.title}</Link>
                      </strong>
                      <span className="admin-table__meta">
                        /{post.category_slug}/{post.slug}
                      </span>
                    </div>
                  </td>
                  <td>{post.category_title}</td>
                  <td>
                    <StatusBadge status={post.status} />
                  </td>
                  <td>{formatDate(post.updated_at)}</td>
                  <td>
                    <div className="admin-table__actions">
                      <Link
                        className="admin-btn admin-btn--sm"
                        href={`/admin/posts/${post.id}`}
                      >
                        edit
                      </Link>

                      <form action={setPostStatusAction}>
                        <input type="hidden" name="id" value={post.id} />
                        <input
                          type="hidden"
                          name="status"
                          value={post.status === "published" ? "draft" : "published"}
                        />
                        <button className="admin-btn admin-btn--sm" type="submit">
                          {post.status === "published" ? "unpublish" : "publish"}
                        </button>
                      </form>

                      <ConfirmForm
                        action={deletePostAction}
                        message="Delete this post permanently?"
                        className="admin-actions"
                      >
                        <input type="hidden" name="id" value={post.id} />
                        <button
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          type="submit"
                        >
                          delete
                        </button>
                      </ConfirmForm>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminPage>
  );
}
