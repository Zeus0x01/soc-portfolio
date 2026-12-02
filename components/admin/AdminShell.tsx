"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SignOutButton } from "./SignOutButton";

const NAV = [
  { label: "dashboard", href: "/admin" },
  { label: "notes / blog", href: "/admin/posts" },
  { label: "categories", href: "/admin/categories" },
  { label: "tags", href: "/admin/tags" },
  { label: "projects", href: "/admin/projects" },
  { label: "experience", href: "/admin/experience" },
  { label: "certifications", href: "/admin/certifications" },
  { label: "profile", href: "/admin/profile" },
  { label: "media", href: "/admin/media" },
  { label: "settings", href: "/admin/settings" },
] as const;

export function AdminShell({
  user,
  children,
}: {
  user: { name?: string | null; email: string };
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link className="admin-brand" href="/admin">
          <span>SN</span> admin
        </Link>

        <nav aria-label="Admin sections">
          <ul className="admin-nav">
            {NAV.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="admin-side__foot">
          <div className="admin-side__user">
            <strong>{user.name || "admin"}</strong>
            <span>{user.email}</span>
          </div>
          <div className="admin-side__links">
            <Link href="/" target="_blank" rel="noreferrer">
              view site ↗
            </Link>
            <SignOutButton />
          </div>
        </div>
      </aside>

      <main className="admin-main" id="main">
        {children}
      </main>
    </div>
  );
}
