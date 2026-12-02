import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ActionForm } from "@/components/admin/ActionForm";
import { Field } from "@/components/admin/Field";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { saveProfileAction } from "@/app/admin/actions/profile";
import { getAdminProfile } from "@/lib/cms/admin";
import {
  formatLabNodes,
  formatPairs,
  formatSkills,
  formatStats,
} from "@/lib/cms/validation";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const query = await searchParams;
  const data = await getAdminProfile();

  return (
    <AdminPage
      eyebrow="// identity"
      title="profile"
      description="The words and links on the home page. Experience, projects and certifications are managed in their own sections."
    >
      <AdminFlash saved={query.saved === "1"} error={query.error} />

      <ActionForm action={saveProfileAction} className="admin-form">
        <div className="admin-grid admin-grid--2">
          <Field label="Name" name="name" defaultValue={data.name ?? ""} required />
          <Field label="Role" name="role" defaultValue={data.role ?? ""} />
        </div>

        <div className="admin-grid admin-grid--2">
          <Field label="Location" name="location" defaultValue={data.location ?? ""} />
          <Field
            label="Summary"
            name="summary"
            hint="Two sentences, shown above the fold."
          >
            <textarea
              className="admin-field__input"
              id="summary"
              name="summary"
              defaultValue={data.summary ?? ""}
              rows={3}
            />
          </Field>
        </div>

        <div className="admin-grid admin-grid--2">
          <Field label="CV label" name="cv_label" defaultValue={data.cv?.label ?? "download cv"} />
          <Field
            label="CV link"
            name="cv_href"
            defaultValue={data.cv?.href ?? "#"}
            hint="A URL, a /api/media/<id> path, or # while there is no CV."
          />
        </div>

        <Field
          label="Profile links"
          name="links"
          hint="One per line: label | https://…"
        >
          <textarea
            className="admin-field__input tall"
            id="links"
            name="links"
            defaultValue={formatPairs(data.links ?? [])}
          />
        </Field>

        <div className="admin-card">
          <h2 className="admin-card__title">about</h2>
          <div className="admin-grid">
            <Field
              label="Intro paragraphs"
              name="about_intro"
              hint="One paragraph per line."
            >
              <textarea
                className="admin-field__input tall"
                id="about_intro"
                name="about_intro"
                defaultValue={(data.about?.intro ?? []).join("\n")}
              />
            </Field>

            <Field
              label="How I work"
              name="about_approach"
              hint="One step per line."
            >
              <textarea
                className="admin-field__input tall"
                id="about_approach"
                name="about_approach"
                defaultValue={(data.about?.approach ?? []).join("\n")}
              />
            </Field>

            <Field
              label="Interests"
              name="about_interests"
              hint="One per line."
            >
              <textarea
                className="admin-field__input"
                id="about_interests"
                name="about_interests"
                defaultValue={(data.about?.interests ?? []).join("\n")}
                rows={5}
              />
            </Field>
          </div>
        </div>

        <div className="admin-card">
          <h2 className="admin-card__title">numbers and toolkit</h2>
          <div className="admin-grid">
            <Field
              label="Stats"
              name="stats"
              hint="One per line: value | label"
            >
              <textarea
                className="admin-field__input"
                id="stats"
                name="stats"
                defaultValue={formatStats(data.stats ?? [])}
                rows={5}
              />
            </Field>

            <Field
              label="Skills"
              name="skills"
              hint="One group per line: Title: item, item, item"
            >
              <textarea
                className="admin-field__input tall"
                id="skills"
                name="skills"
                defaultValue={formatSkills(data.skills ?? [])}
              />
            </Field>
          </div>
        </div>

        <div className="admin-card">
          <h2 className="admin-card__title">lab</h2>
          <Field label="Lab intro" name="lab_intro">
            <textarea
              className="admin-field__input"
              id="lab_intro"
              name="lab_intro"
              defaultValue={data.lab?.intro ?? ""}
              rows={3}
            />
          </Field>

          <div className="admin-grid admin-grid--2">
            <Field
              label="Nodes"
              name="lab_nodes"
              hint="One per line: label | detail"
            >
              <textarea
                className="admin-field__input tall"
                id="lab_nodes"
                name="lab_nodes"
                defaultValue={formatLabNodes(data.lab?.nodes ?? [])}
              />
            </Field>

            <Field
              label="Stack"
              name="lab_stack"
              hint="Comma separated."
            >
              <textarea
                className="admin-field__input tall"
                id="lab_stack"
                name="lab_stack"
                defaultValue={(data.lab?.stack ?? []).join(", ")}
              />
            </Field>
          </div>
        </div>

        <div className="admin-card">
          <h2 className="admin-card__title">contact</h2>
          <Field
            label="Headline"
            name="contact_headline"
            defaultValue={data.contact?.headline ?? ""}
          />
          <Field label="Body" name="contact_body">
            <textarea
              className="admin-field__input"
              id="contact_body"
              name="contact_body"
              defaultValue={data.contact?.body ?? ""}
              rows={3}
            />
          </Field>
          <Field
            label="Contact links"
            name="contact_links"
            hint="One per line: label | https://…"
          >
            <textarea
              className="admin-field__input"
              id="contact_links"
              name="contact_links"
              defaultValue={formatPairs(data.contact?.links ?? [])}
              rows={4}
            />
          </Field>
        </div>

        <div className="admin-actions">
          <SubmitButton>save profile</SubmitButton>
        </div>
      </ActionForm>
    </AdminPage>
  );
}
