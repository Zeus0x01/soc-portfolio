import type { Profile } from "@/lib/profile";
import { SectionHead } from "./SectionHead";

export function About({ profile }: { profile: Profile }) {
  return (
    <section className="sec" id="about" data-section>
      <SectionHead
        index="01"
        title="about"
        note="What I do, how I work a case, and where I am heading."
      />

      <div className="about">
        <div className="about__body">
          <div className="about__intro" data-stagger>
            {profile.about.intro.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <h3 className="about__sub">how i work</h3>
          <ol className="approach">
            {profile.about.approach.map((step, index) => (
              <li className="approach__item" data-stagger key={index}>
                <span className="approach__num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="approach__text">{step}</p>
              </li>
            ))}
          </ol>
        </div>

        <aside className="about__side">
          <ul className="stats" data-stagger>
            {profile.stats.map((stat) => (
              <li className="stat" key={stat.label}>
                <span className="stat__value" data-count={stat.value}>
                  {stat.value}
                </span>
                <span className="stat__label">{stat.label}</span>
              </li>
            ))}
          </ul>

          <div className="interests" data-stagger>
            <h3 className="side-title">interests</h3>
            <ul className="interests__list">
              {profile.about.interests.map((interest) => (
                <li className="chip" key={interest}>
                  {interest}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
