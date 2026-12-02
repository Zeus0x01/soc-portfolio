import type { Profile } from "@/lib/profile";
import { SectionHead } from "./SectionHead";

function CertList({
  title,
  items,
}: {
  title: string;
  items: { name: string; issuer: string; year: string }[];
}) {
  return (
    <div className="certs__col">
      <h3 className="certs__title">{title}</h3>

      {items.length === 0 ? (
        <p className="empty">Nothing listed.</p>
      ) : (
        <ul className="certs__list">
          {items.map((item, index) => (
            <li className="cert" data-stagger key={`${item.name}-${index}`}>
              <span className="cert__name">{item.name}</span>
              <span className="cert__issuer">{item.issuer}</span>
              {item.year && item.year !== "—" ? (
                <span className="cert__year">{item.year}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Certifications({ profile }: { profile: Profile }) {
  return (
    <section className="sec" id="certifications" data-section>
      <SectionHead
        index="05"
        title="certifications"
        note="Formal certifications are kept separate from training and course completions."
      />

      <div className="certs">
        <CertList title="professional" items={profile.certifications} />
        <CertList title="training & courses" items={profile.training} />
      </div>
    </section>
  );
}
