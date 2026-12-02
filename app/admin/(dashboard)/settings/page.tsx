import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ActionForm } from "@/components/admin/ActionForm";
import { Field } from "@/components/admin/Field";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { saveSettingsAction } from "@/app/admin/actions/settings";
import { getAdminSettings } from "@/lib/cms/admin";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const query = await searchParams;
  const settings = await getAdminSettings();

  return (
    <AdminPage
      eyebrow="// system"
      title="settings"
      description="Site name, description and footer copy. The canonical URL comes from NEXT_PUBLIC_SITE_URL."
    >
      <AdminFlash saved={query.saved === "1"} error={query.error} />

      <ActionForm action={saveSettingsAction} className="admin-form">
        <Field
          label="Site name"
          name="siteName"
          defaultValue={settings.siteName ?? ""}
          required
        />

        <Field
          label="Description"
          name="description"
          hint="Used in metadata and the blog header."
        >
          <textarea
            className="admin-field__input"
            id="description"
            name="description"
            defaultValue={settings.description ?? ""}
            rows={3}
          />
        </Field>

        <Field
          label="Footer note"
          name="footerNote"
          hint="A short line in the footer."
          defaultValue={settings.footerNote ?? ""}
        />

        <Field
          label="Contact email"
          name="contactEmail"
          type="email"
          defaultValue={settings.contactEmail ?? ""}
          hint="Optional. Used for reference; contact links are edited in Profile."
        />

        <div className="admin-actions">
          <SubmitButton>save settings</SubmitButton>
        </div>
      </ActionForm>
    </AdminPage>
  );
}
