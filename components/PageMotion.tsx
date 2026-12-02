"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { usePathname } from "next/navigation";

/**
 * A small entrance for the reading pages. The home page has its own timeline;
 * the admin stays still. Everything is skipped when the visitor asks for less
 * motion, and every tween clears its inline styles so content can never be
 * left invisible.
 */
export function PageMotion() {
  const pathname = usePathname();

  useGSAP(
    () => {
      if (!pathname || pathname === "/" || pathname.startsWith("/admin")) {
        return;
      }

      const page = document.querySelector<HTMLElement>("main[data-page]");
      if (!page) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const header = page.querySelectorAll<HTMLElement>(
          ".page-head > *, .article > .crumb, .article__title, .article__meta, .article__tags",
        );
        const controls = page.querySelectorAll<HTMLElement>(
          ".blog__controls, .blog__count",
        );
        const cards = page.querySelectorAll<HTMLElement>(".post");
        const body = page.querySelectorAll<HTMLElement>(
          ".prose, .related, .pager, .article__back, .article-side .toc, .empty",
        );

        const targets = [...header, ...controls, ...cards, ...body];

        if (targets.length === 0) return;

        const tl = gsap.timeline({
          defaults: {
            ease: "steps(5)",
            duration: 0.3,
            immediateRender: false,
          },
        });

        if (header.length > 0) {
          tl.from(header, { opacity: 0, y: 12, stagger: 0.05 });
        }

        if (controls.length > 0) {
          tl.from(controls, { opacity: 0, y: 8, stagger: 0.04 }, "-=0.12");
        }

        if (cards.length > 0) {
          tl.from(
            cards,
            {
              opacity: 0,
              y: 14,
              stagger: 0.06,
              clearProps: "opacity,transform",
            },
            "-=0.1",
          );
        }

        if (body.length > 0) {
          tl.from(
            body,
            {
              opacity: 0,
              y: 10,
              stagger: 0.04,
              clearProps: "opacity,transform",
            },
            "-=0.12",
          );
        }

        // If a tab was backgrounded mid-animation, make sure everything is
        // readable once it comes back.
        const safety = window.setTimeout(() => {
          for (const element of targets) {
            element.style.opacity = "";
            element.style.transform = "";
          }
        }, 1600);

        return () => window.clearTimeout(safety);
      });

      return () => mm.revert();
    },
    { dependencies: [pathname] },
  );

  return null;
}
