import type { Profile } from "@/lib/profile";
import { LinkList } from "./LinkList";

export function Contact({ profile }: { profile: Profile }) {
  return (
    <section className="sec contact" id="contact" data-section>
      <div className="contact__inner" data-stagger>
        <p className="eyebrow">{"// contact"}</p>
        <h2 className="contact__headline">{profile.contact.headline}</h2>
        <p className="contact__body">{profile.contact.body}</p>
        <LinkList links={profile.contact.links} />
      </div>
    </section>
  );
}
