import type { Profile } from "@/lib/profile";
import { SectionHead } from "./SectionHead";

export function Lab({ profile }: { profile: Profile }) {
  return (
    <section className="sec" id="lab" data-section>
      <SectionHead index="06" title="the lab" note={profile.lab.intro} />

      <div className="lab">
        <ol className="lab__chain" data-gate>
          {profile.lab.nodes.map((node) => (
            <li className="lab__node" data-stagger key={node.label}>
              <span className="lab__dot" aria-hidden="true" />
              <span className="lab__label">{node.label}</span>
              <span className="lab__detail">{node.detail}</span>
            </li>
          ))}
        </ol>

        <ul className="lab__stack" data-stagger>
          {profile.lab.stack.map((item) => (
            <li className="chip" key={item}>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
