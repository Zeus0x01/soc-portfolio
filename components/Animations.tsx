"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function Animations() {
  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const intro = gsap.timeline({
        defaults: {
          ease: "steps(5)",
          duration: 0.4,
          immediateRender: false,
        },
      });

      intro
        .from("[data-anim='eyebrow']", { opacity: 0, y: 8 })
        .from("[data-anim='hero-name']", { opacity: 0, y: 20 }, "-=0.2")
        .from("[data-anim='hero-role']", { opacity: 0, y: 12 }, "-=0.25")
        .from("[data-anim='hero-lede']", { opacity: 0, y: 12 }, "-=0.25")
        .from(
          "[data-anim='hero-actions'] > *",
          { opacity: 0, y: 10, stagger: 0.08 },
          "-=0.25",
        )
        .from("[data-anim='terminal']", { opacity: 0, y: 16 }, "-=0.3")
        .from(".ops__bar", { opacity: 0, y: -8 }, "-=0.2")
        .from(".ops__grid", { opacity: 0 }, "-=0.25")
        .from(".ops__radar", { opacity: 0, scale: 0.85 }, "-=0.3")
        .from(".mon", { opacity: 0, y: 12, stagger: 0.12 }, "-=0.3")
        .from(".rack__unit", { opacity: 0, x: 12, stagger: 0.04 }, "-=0.35")
        .from(".ops__foot", { opacity: 0, y: 8 }, "-=0.2")
        .from(".ticker", { opacity: 0 }, "-=0.1");

      for (const section of gsap.utils.toArray<HTMLElement>("[data-section]")) {
        const head = section.querySelector<HTMLElement>(".sec-head");

        if (head) {
          gsap.fromTo(
            head,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.36,
              ease: "steps(5)",
              immediateRender: false,
              clearProps: "opacity,transform",
              scrollTrigger: { trigger: section, start: "top 86%", once: true },
            },
          );
        }

        const items = section.querySelectorAll<HTMLElement>("[data-stagger]");

        if (items.length > 0) {
          gsap.fromTo(
            items,
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.36,
              stagger: 0.08,
              ease: "steps(5)",
              immediateRender: false,
              clearProps: "opacity,transform",
              scrollTrigger: { trigger: section, start: "top 82%", once: true },
            },
          );
        }
      }

      for (const element of gsap.utils.toArray<HTMLElement>("[data-count]")) {
        const raw = element.dataset.count ?? "";
        const digits = raw.replace(/\D/g, "");
        const target = Number.parseInt(digits, 10);

        if (digits === "" || !Number.isFinite(target) || target === 0) continue;

        const counter = { value: 0 };

        gsap.to(counter, {
          value: target,
          duration: 1.1,
          ease: "steps(12)",
          scrollTrigger: { trigger: element, start: "top 92%", once: true },
          onUpdate: () => {
            element.textContent = String(Math.round(counter.value)).padStart(
              digits.length,
              "0",
            );
          },
          onComplete: () => {
            element.textContent = raw;
          },
        });
      }

      gsap.fromTo(
        ".foot",
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.36,
          ease: "steps(5)",
          immediateRender: false,
          clearProps: "opacity",
          scrollTrigger: { trigger: ".foot", start: "top 96%", once: true },
        },
      );

      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      window.addEventListener("load", () => ScrollTrigger.refresh(), {
        once: true,
      });

      // Safety net: if a reveal was triggered but never cleared, make sure a
      // visible element never stays stuck at opacity 0.
      const guard = window.setInterval(() => {
        const elements = document.querySelectorAll<HTMLElement>(
          "[data-stagger], .sec-head",
        );
        for (const element of elements) {
          if (element.style.opacity !== "0") continue;
          const rect = element.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            element.style.opacity = "";
            element.style.transform = "";
          }
        }
      }, 1500);

      return () => window.clearInterval(guard);
    });

    return () => mm.revert();
  });

  return null;
}
