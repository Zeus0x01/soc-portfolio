import Link from "next/link";
import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { Field } from "@/components/admin/Field";
import { SubmitButton } from "@/components/admin/SubmitButton";
import {
  deleteExperienceAction,
  saveExperienceAction,
} from "@/app/admin/actions/experience";
import { getAdminExperience, listAdminExperience } from "@/lib/cms/admin";

export const dynamic = "force-dynamic";

export default async function ExperiencePage({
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

  const [items, editing] = await Promise.all([
    listAdminExperience(),
    query.edit ? getAdminExperience(query.edit) : Promise.resolve(undefined),
  ]);

  return (
    <AdminPage
      eyebrow="// portfolio"
      title="experience"
      description="The timeline on the home page. One row per role, newest first."
      actions={
        <Link className="admin-btn" href="/admin/experience">
          new role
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
            {editing ? "edit role" : "new role"}
          </h2>

          <ActionForm action={saveExperienceAction} className="admin-form">
            <input type="hidden" name="id" value={editing?.id ?? ""} />

            <Field
              label="Period"
              name="period"
              defaultValue={editing?.period}
              placeholder="2024 — present"
              required
            />

            <Field
              label="Role"
              name="role"
              defaultValue={editing?.role}
              required
            />

            <Field
              label="Organisation"
              name="org"
              defaultValue={editing?.org}
              required
            />

            <Field
              label="Points"
              name="points"
              hint="One per line. These become the bullets under the role."
            >
              <textarea
                className="admin-field__input tall"
                id="points"
                name="points"
                defaultValue={editing?.points.join("\n") ?? ""}
              />
            </Field>

            <Field
              label="Sort order"
              name="sort_order"
              type="number"
              defaultValue={editing?.sort_order ?? 0}
            />

            <div className="admin-actions">
              <SubmitButton>
                {editing ? "save role" : "create role"}
              </SubmitButton>
              {editing ? (
                <Link
                  className="admin-btn admin-btn--ghost"
                  href="/admin/experience"
                >
                  cancel
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </section>

        <section className="admin-card">
          <h2 className="admin-card__title">timeline</h2>

          {items.length === 0 ? (
            <p className="admin-empty">No experience rows yet.</p>
          ) : (
            <ul className="admin-list">
              {items.map((item) => (
                <li className="admin-list__item" key={item.id}>
                  <div>
                    <strong>
                      {item.role} · {item.org}
                    </strong>
                    <span>
                      {item.period} · {item.points.length} points
                    </span>
                  </div>
                  <div className="admin-actions">
                    <Link
                      className="admin-btn admin-btn--sm"
                      href={`/admin/experience?edit=${item.id}`}
                    >
                      edit
                    </Link>
                    <ConfirmForm
                      action={deleteExperienceAction}
                      message="Delete this role?"
                      className="admin-actions"
                    >
                      <input type="hidden" name="id" value={item.id} />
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
