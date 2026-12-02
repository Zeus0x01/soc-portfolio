"use client";

import { useEffect } from "react";

/**
 * Pauses CSS animations inside gated panels while they are off-screen.
 * The panels keep their layout and final frame; only the animation clock stops.
 */
export function MotionGate() {
  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-gate]"),
    );
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("is-live", entry.isIntersecting);
        }
      },
      { rootMargin: "160px 0px" },
    );

    for (const target of targets) observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return null;
}
