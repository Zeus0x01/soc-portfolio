import type { Profile } from "@/lib/profile";
import { SectionHead } from "./SectionHead";

export function Skills({ profile }: { profile: Profile }) {
  return (
    <section className="sec sec--tinted" id="toolkit" data-section>
      <SectionHead
        index="02"
        title="toolkit"
        note="The stack I reach for, grouped by the work it does."
      />

      <div className="skills">
        {profile.skills.map((group) => (
          <article className="skill" data-stagger key={group.title}>
            <h3 className="skill__title">{group.title}</h3>
            <ul className="skill__items">
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
