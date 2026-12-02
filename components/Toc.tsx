"use client";

import { useEffect, useState } from "react";
import type { TocEntry } from "@/lib/markdown";

export function Toc({ entries }: { entries: TocEntry[] }) {
  const [active, setActive] = useState<string>("");
  const key = entries.map((entry) => entry.id).join("|");

  useEffect(() => {
    const ids = key === "" ? [] : key.split("|");
    const headings = ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((record) => record.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          );
        const first = visible[0];
        if (first) setActive(first.target.id);
      },
      { rootMargin: "-88px 0px -65% 0px" },
    );

    for (const heading of headings) observer.observe(heading);
    return () => observer.disconnect();
  }, [key]);

  if (entries.length < 2) return null;

  return (
    <nav className="toc" aria-label="Table of contents">
      <p className="toc__label">on this page</p>
      <ol className="toc__list">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="toc__item"
            style={{
              paddingInlineStart: `${Math.max(0, entry.depth - 2) * 0.55}rem`,
            }}
          >
            <a
              href={`#${entry.id}`}
              dir="auto"
              className={entry.id === active ? "is-active" : undefined}
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
