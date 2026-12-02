import type { Profile } from "@/lib/profile";
import { SectionHead } from "./SectionHead";

export function Experience({ profile }: { profile: Profile }) {
  return (
    <section className="sec" id="experience" data-section>
      <SectionHead
        index="03"
        title="experience"
        note="Where I have worked, what I owned, and what changed while I was there."
      />

      <ol className="timeline">
        {profile.experience.map((item) => (
          <li className="tl" data-stagger key={`${item.org}-${item.period}`}>
            <p className="tl__period">{item.period}</p>
            <div className="tl__main">
              <h3 className="tl__role">{item.role}</h3>
              <p className="tl__org">{item.org}</p>
              <ul className="tl__points">
                {item.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
