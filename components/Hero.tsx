import type { Profile } from "@/lib/profile";
import { SocScene } from "./SocScene";

function isExternal(href: string): boolean {
  return href.startsWith("http");
}

export function Hero({
  profile,
  categoryCount,
  noteCount,
}: {
  profile: Profile;
  categoryCount: number;
  noteCount: number;
}) {
  return (
    <header className="hero">
      <div className="hero__grid">
        <div className="hero__intro">
          <p className="eyebrow" data-anim="eyebrow">
            {"// soc analyst"}
          </p>

          <h1 className="hero__name" data-anim="hero-name">
            {profile.name}
          </h1>

          <p className="hero__role" data-anim="hero-role">
            {profile.role}
          </p>

          <p className="hero__lede" data-anim="hero-lede">
            {profile.summary}
          </p>

          <div className="hero__actions" data-anim="hero-actions">
            <a className="btn btn--primary" href={profile.cv.href}>
              {profile.cv.label}
            </a>

            <ul className="hero__social">
              {profile.links.map((link) => (
                <li key={link.label}>
                  <a
                    className="text-link"
                    href={link.href}
                    {...(isExternal(link.href)
                      ? { target: "_blank", rel: "noreferrer noopener" }
                      : {})}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="terminal" data-anim="terminal">
          <div className="terminal__bar" aria-hidden="true">
            <i />
            <i />
            <i />
            <span className="terminal__title">~/notes</span>
          </div>
          <div className="terminal__body">
            <p>
              <span className="terminal__prompt">$</span> whoami
            </p>
            <p className="terminal__out">soc-analyst · blue-team</p>
            <p>
              <span className="terminal__prompt">$</span> ls blog/
            </p>
            <p className="terminal__out">
              {categoryCount}{" "}
              {categoryCount === 1 ? "category" : "categories"} · {noteCount}{" "}
              {noteCount === 1 ? "article" : "articles"}
            </p>
            <p>
              <span className="terminal__prompt">$</span> tail -f alerts
            </p>
            <p className="terminal__out terminal__alert">
              <span className="terminal__warn">!!</span> 14 failed logons ·
              10.0.0.42
            </p>
            <p>
              <span className="terminal__prompt">$</span> status
            </p>
            <p className="terminal__out">
              <span className="terminal__ok">ok</span> neon postgres{" "}
              <span className="cursor" aria-hidden="true" />
            </p>
          </div>
        </div>
      </div>

      <SocScene />

      <p className="scroll-hint">scroll ↓</p>
    </header>
  );
}
