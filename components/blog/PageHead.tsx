import Link from "next/link";
import type { ReactNode } from "react";
import { isArabic } from "@/lib/format";

export function PageHead({
  eyebrow,
  title,
  lede,
  meta,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="page-head">
      <p className="eyebrow">{eyebrow}</p>
      <h1
        className={isArabic(title) ? "page-head__title is-ar" : "page-head__title"}
        dir="auto"
        lang={isArabic(title) ? "ar" : undefined}
      >
        {title}
      </h1>
      {lede ? <p className="page-head__lede">{lede}</p> : null}
      {meta ? <p className="page-head__meta">{meta}</p> : null}
      {children}
      <p className="page-head__back">
        <Link className="text-link" href="/blog">
          ← all articles
        </Link>
      </p>
    </header>
  );
}
