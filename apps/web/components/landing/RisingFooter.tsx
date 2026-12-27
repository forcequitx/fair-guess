"use client";

import { type ReactNode, useEffect, useRef } from "react";

import styles from "./RisingFooter.module.css";

/** How much later the right edge of the screen starts than the left one, and how much later each pixel
    further down starts. */
const ACROSS_MS = 340;
const DOWN_MS_PER_PX = 1.1;

/** A sheet that slides over the last scene. The parts of the footer with `data-rise` spring up from below in
    a wave as soon as they are on the screen, and again each time the footer comes back. */
export function RisingFooter({ children }: { children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const own = sheet.current;
    if (!own) return;
    const parts = [...own.querySelectorAll<HTMLElement>("[data-rise]")];

    const arrivals = new IntersectionObserver((entries) => {
      const arrived = entries.filter(({ isIntersecting }) => isIntersecting);
      const highest = Math.min(...arrived.map(({ boundingClientRect }) => boundingClientRect.top));
      for (const { target, boundingClientRect: box } of arrived) {
        const delay = (box.left / innerWidth) * ACROSS_MS + (box.top - highest) * DOWN_MS_PER_PX;
        (target as HTMLElement).style.setProperty("--delay", `${Math.round(delay)}ms`);
        target.setAttribute("data-risen", "");
        arrivals.unobserve(target);
      }
    });

    const visits = new IntersectionObserver((entries) => {
      const isHere = entries.at(-1)?.isIntersecting ?? false;
      for (const part of parts) {
        if (isHere) {
          arrivals.observe(part);
        } else {
          arrivals.unobserve(part);
          part.removeAttribute("data-risen");
        }
      }
    });
    visits.observe(own);
    return () => {
      visits.disconnect();
      arrivals.disconnect();
    };
  }, []);

  return (
    <div ref={sheet} className={styles.sheet}>
      {children}
    </div>
  );
}
