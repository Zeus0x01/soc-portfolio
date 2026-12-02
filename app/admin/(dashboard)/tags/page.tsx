import Link from "next/link";
import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { Field } from "@/components/admin/Field";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { deleteTagAction, saveTagAction } from "@/app/admin/actions/tags";
import { getAdminTag, listAdminTags } from "@/lib/cms/admin";

export const dynamic = "force-dynamic";

export default async function TagsPage({
  searchParams,
}: {
  searchParams: Promise<{
    edit?: string;
    saved?: string;
    deleted?: string;
    error?: string;
  }>;
}) {
  const query = await searchParams;

  const [tags, editing] = await Promise.all([
    listAdminTags(),
    query.edit ? getAdminTag(query.edit) : Promise.resolve(undefined),
  ]);

  return (
    <AdminPage
      eyebrow="// taxonomy"
      title="tags"
      description="Tags are created from the post editor when you type them. They give you /tag/<slug> archive pages."
      actions={
        <Link className="admin-btn" href="/admin/tags">
          new tag
        </Link>
      }
    >
      <AdminFlash
        saved={query.saved === "1"}
        deleted={query.deleted === "1"}
        error={query.error}
      />

      <div className="admin-split">
        <section className="admin-card">
          <h2 className="admin-card__title">
            {editing ? "edit tag" : "new tag"}
          </h2>

          <ActionForm action={saveTagAction} className="admin-form">
            <input type="hidden" name="id" value={editing?.id ?? ""} />

            <Field
              label="Name"
              name="name"
              defaultValue={editing?.name}
              required
            />

            <Field
              label="Slug"
              name="slug"
              defaultValue={editing?.slug}
              hint="Leave empty to generate it from the name."
            />

            <div className="admin-actions">
              <SubmitButton>{editing ? "save tag" : "create tag"}</SubmitButton>
              {editing ? (
                <Link className="admin-btn admin-btn--ghost" href="/admin/tags">
                  cancel
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </section>

        <section className="admin-card">
          <h2 className="admin-card__title">all tags</h2>

          {tags.length === 0 ? (
            <p className="admin-empty">No tags yet.</p>
          ) : (
            <ul className="admin-list">
              {tags.map((tag) => (
                <li className="admin-list__item" key={tag.id}>
                  <div>
                    <strong>#{tag.name}</strong>
                    <span>
                      /{tag.slug} · {tag.post_count} posts
                    </span>
                  </div>
                  <div className="admin-actions">
                    <Link
                      className="admin-btn admin-btn--sm"
                      href={`/admin/tags?edit=${tag.id}`}
                    >
                      edit
                    </Link>
                    <ConfirmForm
                      action={deleteTagAction}
                      message="Delete this tag? Remove it from posts first."
                      className="admin-actions"
                    >
                      <input type="hidden" name="id" value={tag.id} />
                      <button
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        type="submit"
                      >
                        delete
                      </button>
                    </ConfirmForm>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminPage>
  );
}
