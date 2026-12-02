import type { ProfileLink } from "@/lib/profile";

export function LinkList({
  links,
  className = "btn",
}: {
  links: ProfileLink[];
  className?: string;
}) {
  return (
    <ul className="link-row">
      {links.map((link) => (
        <li key={link.label}>
          <a
            className={className}
            href={link.href}
            {...(link.href.startsWith("http")
              ? { target: "_blank", rel: "noreferrer noopener" }
              : {})}
          >
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
