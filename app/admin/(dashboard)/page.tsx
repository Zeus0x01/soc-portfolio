import Link from "next/link";
import { AdminPage } from "@/components/admin/AdminPage";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { getDashboardCounts, listAdminPosts } from "@/lib/cms/admin";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const STATS = [
  ["posts", "posts"],
  ["published", "published"],
  ["drafts", "drafts"],
  ["scheduled", "scheduled"],
  ["categories", "categories"],
  ["tags", "tags"],
  ["media", "media"],
  ["projects", "projects"],
] as const;

export default async function AdminDashboard() {
  const [counts, posts] = await Promise.all([
    getDashboardCounts(),
    listAdminPosts(),
  ]);

  const recent = posts.slice(0, 6);

  return (
    <AdminPage
      eyebrow="// dashboard"
      title="dashboard"
      description="One source of truth for the public site. Everything below is stored in Neon Postgres."
      actions={
        <>
          <Link className="admin-btn admin-btn--primary" href="/admin/posts/new">
            new note
          </Link>
          <Link className="admin-btn" href="/" target="_blank" rel="noreferrer">
            view site ↗
          </Link>
        </>
      }
    >
      <div className="admin-grid admin-grid--stats">
        {STATS.map(([key, label]) => (
          <div className="admin-stat" key={key}>
            <span className="admin-stat__value">{counts[key]}</span>
            <span className="admin-stat__label">{label}</span>
          </div>
        ))}
      </div>

      <div className="admin-split">
        <section className="admin-card">
          <h2 className="admin-card__title">recent notes</h2>

          {recent.length === 0 ? (
            <p className="admin-muted">No notes yet.</p>
          ) : (
            <ul className="admin-list">
              {recent.map((post) => (
                <li className="admin-list__item" key={post.id}>
                  <div>
                    <strong>
                      <Link href={`/admin/posts/${post.id}`}>{post.title}</Link>
                    </strong>
                    <span>
                      {post.category_title} · updated{" "}
                      {formatDate(post.updated_at)}
                    </span>
                  </div>
                  <StatusBadge status={post.status} />
                </li>
              ))}
            </ul>
          )}

          <p className="admin-actions" style={{ marginTop: "0.8rem" }}>
            <Link className="admin-btn admin-btn--sm" href="/admin/posts">
              all notes
            </Link>
          </p>
        </section>

        <section className="admin-card">
          <h2 className="admin-card__title">quick links</h2>
          <ul className="admin-list">
            <li className="admin-list__item">
              <div>
                <strong>
                  <Link href="/admin/categories">Categories</Link>
                </strong>
                <span>{counts.categories} category rows</span>
              </div>
            </li>
            <li className="admin-list__item">
              <div>
                <strong>
                  <Link href="/admin/media">Media</Link>
                </strong>
                <span>{counts.media} files in the uploads bucket</span>
              </div>
            </li>
            <li className="admin-list__item">
              <div>
                <strong>
                  <Link href="/admin/profile">Profile</Link>
                </strong>
                <span>name, links, about, skills and contact</span>
              </div>
            </li>
            <li className="admin-list__item">
              <div>
                <strong>
                  <Link href="/admin/settings">Settings</Link>
                </strong>
                <span>site name, description and footer</span>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </AdminPage>
  );
}
