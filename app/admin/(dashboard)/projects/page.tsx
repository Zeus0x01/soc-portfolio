import Link from "next/link";
import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { Field } from "@/components/admin/Field";
import { MediaUrlField } from "@/components/admin/MediaUrlField";
import { SubmitButton } from "@/components/admin/SubmitButton";
import {
  deleteProjectAction,
  saveProjectAction,
} from "@/app/admin/actions/projects";
import { getAdminProject, listAdminProjects } from "@/lib/cms/admin";

export const dynamic = "force-dynamic";

export default async function ProjectsPage({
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

  const [projects, editing] = await Promise.all([
    listAdminProjects(),
    query.edit ? getAdminProject(query.edit) : Promise.resolve(undefined),
  ]);

  return (
    <AdminPage
      eyebrow="// portfolio"
      title="projects"
      description="Case studies and detection work. The first featured project gets the large card on the home page."
      actions={
        <Link className="admin-btn" href="/admin/projects">
          new project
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
            {editing ? "edit project" : "new project"}
          </h2>

          <ActionForm action={saveProjectAction} className="admin-form">
            <input type="hidden" name="id" value={editing?.id ?? ""} />

            <Field
              label="Title"
              name="title"
              defaultValue={editing?.title}
              required
            />

            <Field
              label="Slug"
              name="slug"
              defaultValue={editing?.slug}
              hint="Leave empty to generate it from the title."
            />

            <Field label="Summary" name="summary">
              <textarea
                className="admin-field__input"
                id="summary"
                name="summary"
                defaultValue={editing?.summary ?? ""}
                rows={3}
              />
            </Field>

            <Field
              label="Body"
              name="body"
              hint="Markdown notes for this project."
            >
              <textarea
                className="admin-field__input tall"
                id="body"
                name="body"
                defaultValue={editing?.body ?? ""}
              />
            </Field>

            <Field label="Tags" name="tags" hint="Comma separated.">
              <input
                className="admin-field__input"
                id="tags"
                name="tags"
                defaultValue={editing?.tags.join(", ") ?? ""}
              />
            </Field>

            <div className="admin-grid admin-grid--2">
              <Field label="Repository URL" name="repo_url">
                <input
                  className="admin-field__input"
                  id="repo_url"
                  name="repo_url"
                  type="url"
                  defaultValue={editing?.repo_url ?? ""}
                />
              </Field>

              <Field label="Demo URL" name="demo_url">
                <input
                  className="admin-field__input"
                  id="demo_url"
                  name="demo_url"
                  type="url"
                  defaultValue={editing?.demo_url ?? ""}
                />
              </Field>
            </div>

            <MediaUrlField
              label="Image"
              name="image"
              defaultValue={editing?.image}
              hint="Used on the featured project card."
            />

            <label className="admin-check">
              <input
                type="checkbox"
                name="featured"
                defaultChecked={editing?.featured ?? false}
              />
              featured
            </label>

            <Field
              label="Sort order"
              name="sort_order"
              type="number"
              defaultValue={editing?.sort_order ?? 0}
            />

            <div className="admin-actions">
              <SubmitButton>
                {editing ? "save project" : "create project"}
              </SubmitButton>
              {editing ? (
                <Link
                  className="admin-btn admin-btn--ghost"
                  href="/admin/projects"
                >
                  cancel
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </section>

        <section className="admin-card">
          <h2 className="admin-card__title">all projects</h2>

          {projects.length === 0 ? (
            <p className="admin-empty">No projects yet.</p>
          ) : (
            <ul className="admin-list">
              {projects.map((project) => (
                <li className="admin-list__item" key={project.id}>
                  <div>
                    <strong>{project.title}</strong>
                    <span>
                      /{project.slug} · {project.tags.join(", ") || "no tags"}
                    </span>
                  </div>
                  <div className="admin-actions">
                    {project.featured ? (
                      <span className="admin-badge admin-badge--published">
                        featured
                      </span>
                    ) : null}
                    <Link
                      className="admin-btn admin-btn--sm"
                      href={`/admin/projects?edit=${project.id}`}
                    >
                      edit
                    </Link>
                    <ConfirmForm
                      action={deleteProjectAction}
                      message="Delete this project?"
                      className="admin-actions"
                    >
                      <input type="hidden" name="id" value={project.id} />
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
