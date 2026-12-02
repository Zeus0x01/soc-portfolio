import Link from "next/link";
import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { Field } from "@/components/admin/Field";
import { SubmitButton } from "@/components/admin/SubmitButton";
import {
  deleteCategoryAction,
  saveCategoryAction,
} from "@/app/admin/actions/categories";
import { getAdminCategory, listAdminCategories } from "@/lib/cms/admin";
import { ACCENTS } from "@/lib/cms/types";

export const dynamic = "force-dynamic";

export default async function CategoriesPage({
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

  const [categories, editing] = await Promise.all([
    listAdminCategories(),
    query.edit ? getAdminCategory(query.edit) : Promise.resolve(undefined),
  ]);

  return (
    <AdminPage
      eyebrow="// taxonomy"
      title="categories"
      description="A category is the first URL segment: /blog/<category>/<slug>. Posts can only move between existing categories."
      actions={
        <Link className="admin-btn" href="/admin/categories">
          new category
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
            {editing ? "edit category" : "new category"}
          </h2>

          <ActionForm action={saveCategoryAction} className="admin-form">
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

            <Field label="Description" name="description">
              <textarea
                className="admin-field__input"
                id="description"
                name="description"
                defaultValue={editing?.description ?? ""}
                rows={3}
              />
            </Field>

            <Field label="Accent" name="accent">
              <select
                className="admin-field__input"
                id="accent"
                name="accent"
                defaultValue={editing?.accent ?? "orange"}
              >
                {ACCENTS.map((accent) => (
                  <option key={accent} value={accent}>
                    {accent}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Sort order"
              name="sort_order"
              type="number"
              defaultValue={editing?.sort_order ?? 0}
            />

            <div className="admin-actions">
              <SubmitButton>
                {editing ? "save category" : "create category"}
              </SubmitButton>
              {editing ? (
                <Link
                  className="admin-btn admin-btn--ghost"
                  href="/admin/categories"
                >
                  cancel
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </section>

        <section className="admin-card">
          <h2 className="admin-card__title">all categories</h2>

          {categories.length === 0 ? (
            <p className="admin-empty">No categories yet.</p>
          ) : (
            <ul className="admin-list">
              {categories.map((category) => (
                <li className="admin-list__item" key={category.id}>
                  <div>
                    <strong>{category.title}</strong>
                    <span>
                      /{category.slug} · {category.post_count} posts ·{" "}
                      {category.accent}
                    </span>
                  </div>
                  <div className="admin-actions">
                    <Link
                      className="admin-btn admin-btn--sm"
                      href={`/admin/categories?edit=${category.id}`}
                    >
                      edit
                    </Link>
                    <ConfirmForm
                      action={deleteCategoryAction}
                      message="Delete this category? Posts must be moved first."
                      className="admin-actions"
                    >
                      <input type="hidden" name="id" value={category.id} />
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
