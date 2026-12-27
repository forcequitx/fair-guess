"use client";

import { type CSSProperties, useRef } from "react";

import type { Span } from "@/lib/market-text";
import { useSwell } from "@/lib/use-swell";

type Props = {
  chances: readonly number[];
  chosen?: Span;
  /** Gives the row its size, and the columns their colour and movement. */
  className: string | undefined;
};

/** The bare columns of a forecast. Each knows its height and its place in the row, from 0 to 1, and in a
    scene for the mouse also its lift. */
export function ForecastColumns({ chances, chosen, className }: Props) {
  const row = useRef<HTMLSpanElement>(null);
  useSwell(row, chances.length);
  const highest = Math.max(...chances);
  return (
    <span ref={row} className={className} aria-hidden>
      {chances.map((chance, i) => (
        <span
          key={i}
          data-chosen={(chosen && i >= chosen.first && i <= chosen.last) || undefined}
          style={{ "--height": chance / highest, "--at": i / chances.length } as CSSProperties}
        />
      ))}
    </span>
  );
}
