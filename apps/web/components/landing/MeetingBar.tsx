"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { wantsLessMotion } from "@/lib/motion";

/** Pixels from the start or the end of the page. The space between the two numbers keeps a small scroll
    from moving the parts back and forth. */
const APART_WITHIN = 50;
const TOGETHER_BEYOND = 110;
/** The end counts this much earlier, so that the parts are in their corners before the footer comes. */
const END_AHEAD = 110;

const FLIGHT_MS = 640;
const NEXT_PART_MS = 40;
/** Goes a little too far and comes back. */
const FLIGHT_CURVE = "cubic-bezier(0.3, 1.2, 0.5, 1)";

type Props = { className: string | undefined; children: ReactNode };

/** Its children lie in the corners of the screen at the start and at the end of the page, and in one bar
    between them. CSS holds both places under `data-together`, and this moves the children from one to the other. */
export function MeetingBar({ className, children }: Props) {
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const own = bar.current;
    const page = own?.parentElement;
    if (!own || !page) return;
    let isTogether = false;
    let flights: Animation[] = [];

    function move(): void {
      if (!own) return;
      /** Read before the running flights end, so a part that turns around starts from where it is. */
      const starts = [...own.children].map((part) => ({ part, from: part.getBoundingClientRect() }));
      flights.forEach((flight) => flight.cancel());
      own.toggleAttribute("data-together", isTogether);
      flights = wantsLessMotion()
        ? []
        : starts.map(({ part, from }, i) =>
            part.animate(framesOf(from, part.getBoundingClientRect()), {
              duration: FLIGHT_MS,
              delay: i * NEXT_PART_MS,
              easing: FLIGHT_CURVE,
              fill: "backwards",
            }),
          );
    }

    function update(): void {
      if (!page) return;
      const { top, bottom } = page.getBoundingClientRect();
      const distance = Math.min(-top, bottom - innerHeight - END_AHEAD);
      const next = distance > (isTogether ? APART_WITHIN : TOGETHER_BEYOND);
      if (next === isTogether) return;
      isTogether = next;
      move();
    }

    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
      flights.forEach((flight) => flight.cancel());
      own.removeAttribute("data-together");
    };
  }, []);

  return (
    <header ref={bar} className={className}>
      {children}
    </header>
  );
}

/** The way from the old box of a part to its new one. On a phone the width changes too, and the margin
    fills the difference, so that the parts beside it keep their places. */
function framesOf(from: DOMRect, to: DOMRect): Keyframe[] {
  const start: Keyframe = { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` };
  const end: Keyframe = { transform: "none" };
  if (Math.abs(from.width - to.width) < 1) return [start, end];
  return [
    { ...start, width: `${from.width}px`, marginRight: `${to.width - from.width}px` },
    { ...end, width: `${to.width}px`, marginRight: "0px" },
  ];
}
