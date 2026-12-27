"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { ForecastColumns } from "@/components/landing/ForecastColumns";
import { marketInFront, useLandingMarkets } from "@/lib/landing-markets";
import { between, eased, followScene, partOf, wantsLessMotion } from "@/lib/motion";

import styles from "./ClosingScene.module.css";

const PARTS = { ring: [0, 0.64], letter: [0.62, 0.8], letters: [0.6, 0.82], rest: [0.72, 0.94] } as const;

/** The columns of the forecast lead the scene in. The film ends as it began: a ring comes back from outside
    the screen. It becomes the round part of the "g" in "Pick a range", and the other letters come out of it. */
export function ClosingScene({ children }: { children: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const ring = useRef<HTMLElement>(null);
  const { list } = useLandingMarkets();
  const market = list && marketInFront(list);

  useEffect(() => {
    const own = section.current;
    const round = ring.current;
    if (!own || !round || wantsLessMotion()) return;
    /** The way from the place of the ring to the middle of the screen, and the size that surrounds it. */
    let start = { x: 0, y: 0, scale: 1 };

    return followScene(own, {
      measure() {
        const stage = own.firstElementChild;
        if (!stage) return;
        round.style.transform = "none";
        const [box, place] = [stage.getBoundingClientRect(), round.getBoundingClientRect()];
        const hole = round.clientWidth / 2;
        start = {
          x: box.left + box.width / 2 - (place.left + place.width / 2),
          y: box.top + box.height / 2 - (place.top + place.height / 2),
          scale: (Math.hypot(box.width, box.height) / 2 / hole) * 1.06,
        };
      },
      draw(at) {
        const left = 1 - partOf(at, PARTS.ring);
        const [x, y] = [between(0, start.x, eased(left)), between(0, start.y, eased(left))];
        round.style.transform = `translate(${x}px, ${y}px) scale(${start.scale ** (left ** 1.6)})`;
        own.style.setProperty("--letter", eased(partOf(at, PARTS.letter)).toFixed(4));
        own.style.setProperty("--letters", eased(partOf(at, PARTS.letters)).toFixed(4));
        own.style.setProperty("--rest", eased(partOf(at, PARTS.rest)).toFixed(4));
      },
    });
  }, []);

  /** Someone who reaches the button with the Tab key sees the end of the scene. */
  function showEnd(): void {
    if (!wantsLessMotion()) section.current?.scrollIntoView({ block: "end" });
  }

  return (
    <section ref={section} className={styles.section}>
      <div className={styles.stage}>
        <div className={styles.content}>
          <h2 className={styles.headline}>
            <span className="visually-hidden">Pick a range</span>
            <span aria-hidden>
              <span className={styles.before}>Pick a ran</span>
              <i className={styles.place}>
                <i ref={ring} className={styles.ring} />
              </i>
              <span className={styles.letter}>g</span>
              <span className={styles.after}>e</span>
            </span>
          </h2>
          <div className={styles.rest} onFocus={showEnd}>
            {children}
          </div>
        </div>
      </div>
      {market && <ForecastColumns chances={market.chances} className={styles.skyline} />}
    </section>
  );
}
