"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { label: "about", href: "/#about" },
  { label: "work", href: "/#work" },
  { label: "blog", href: "/blog" },
  { label: "lab", href: "/#lab" },
  { label: "contact", href: "/#contact" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const onBlog =
    pathname === "/blog" ||
    pathname.startsWith("/blog/") ||
    pathname.startsWith("/category/") ||
    pathname.startsWith("/tag/");

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="site-head">
      <div className="site-head__inner">
        <Link className="logo" href="/" aria-label="SOC Notes, home">
          <span className="logo__mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="logo__word">SOC Notes</span>
        </Link>

        <nav className="site-head__nav" aria-label="Sections">
          {NAV.map((item) => {
            const active = item.href === "/blog" && onBlog;

            return (
              <Link
                className={active ? "site-head__link is-active" : "site-head__link"}
                href={item.href}
                key={item.href}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="site-head__right">
          <span className="site-head__status">SOC ANALYST</span>

          <button
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "close" : "menu"}
          </button>
        </div>
      </div>

      <div className="mobile-nav" id="mobile-nav" data-open={open}>
        <nav aria-label="Mobile sections">
          {NAV.map((item) => {
            const active = item.href === "/blog" && onBlog;

            return (
              <Link
                className={
                  active ? "mobile-nav__link is-active" : "mobile-nav__link"
                }
                href={item.href}
                key={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
