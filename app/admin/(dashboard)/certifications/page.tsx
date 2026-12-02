import Link from "next/link";
import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { Field } from "@/components/admin/Field";
import { SubmitButton } from "@/components/admin/SubmitButton";
import {
  deleteCertificationAction,
  saveCertificationAction,
} from "@/app/admin/actions/certifications";
import {
  getAdminCertification,
  listAdminCertifications,
} from "@/lib/cms/admin";
import { CERT_KINDS } from "@/lib/cms/types";

export const dynamic = "force-dynamic";

export default async function CertificationsPage({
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
    listAdminCertifications(),
    query.edit
      ? getAdminCertification(query.edit)
      : Promise.resolve(undefined),
  ]);

  return (
    <AdminPage
      eyebrow="// portfolio"
      title="certifications"
      description="Formal certifications and training. Both render in separate columns on the home page."
      actions={
        <Link className="admin-btn" href="/admin/certifications">
          new entry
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
            {editing ? "edit entry" : "new entry"}
          </h2>

          <ActionForm action={saveCertificationAction} className="admin-form">
            <input type="hidden" name="id" value={editing?.id ?? ""} />

            <Field
              label="Name"
              name="name"
              defaultValue={editing?.name}
              required
            />

            <Field
              label="Issuer"
              name="issuer"
              defaultValue={editing?.issuer}
              required
            />

            <Field
              label="Year"
              name="year"
              defaultValue={editing?.year}
              required
            />

            <Field label="Kind" name="kind">
              <select
                className="admin-field__input"
                id="kind"
                name="kind"
                defaultValue={editing?.kind ?? "certification"}
              >
                {CERT_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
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
                {editing ? "save entry" : "create entry"}
              </SubmitButton>
              {editing ? (
                <Link
                  className="admin-btn admin-btn--ghost"
                  href="/admin/certifications"
                >
                  cancel
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </section>

        <section className="admin-card">
          <h2 className="admin-card__title">all entries</h2>

          {items.length === 0 ? (
            <p className="admin-empty">No certifications or training yet.</p>
          ) : (
            <ul className="admin-list">
              {items.map((item) => (
                <li className="admin-list__item" key={item.id}>
                  <div>
                    <strong>
                      {item.name} · {item.issuer}
                    </strong>
                    <span>
                      {item.year} · {item.kind}
                    </span>
                  </div>
                  <div className="admin-actions">
                    <Link
                      className="admin-btn admin-btn--sm"
                      href={`/admin/certifications?edit=${item.id}`}
                    >
                      edit
                    </Link>
                    <ConfirmForm
                      action={deleteCertificationAction}
                      message="Delete this certification or training entry?"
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
