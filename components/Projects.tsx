import { type Profile, type ProjectItem } from "@/lib/profile";
import { SectionHead } from "./SectionHead";

function WorkCard({
  project,
  featured = false,
}: {
  project: ProjectItem;
  featured?: boolean;
}) {
  const className = featured ? "work__card work__card--feature" : "work__card";

  const body = (
    <>
      <div className="work__text">
        {featured ? (
          <p className="work__flag">featured case</p>
        ) : null}
        <h3 className="work__title">{project.title}</h3>
        <p className="work__summary">{project.summary}</p>
        <ul className="work__tags">
          {project.tags.map((tag) => (
            <li className="chip" key={tag}>
              {tag}
            </li>
          ))}
        </ul>
      </div>

      {featured && project.image ? (
        <div className="work__visual">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={project.image} alt="" loading="lazy" />
        </div>
      ) : null}
    </>
  );

  if (project.href) {
    return (
      <a
        className={className}
        href={project.href}
        data-stagger
        {...(project.href.startsWith("http")
          ? { target: "_blank", rel: "noreferrer noopener" }
          : {})}
      >
        {body}
      </a>
    );
  }

  return (
    <article className={className} data-stagger>
      {body}
    </article>
  );
}

export function Projects({ profile }: { profile: Profile }) {
  const [feature, ...rest] = profile.projects;

  return (
    <section className="sec" id="work" data-section>
      <SectionHead
        index="04"
        title="selected work"
        note="Investigations, detection content and tooling. One case in detail, the rest as one-liners."
      />

      <div className="work">
        {feature ? <WorkCard project={feature} featured /> : null}

        {rest.length > 0 ? (
          <div className="work__grid">
            {rest.map((project) => (
              <WorkCard project={project} key={project.title} />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
