"use client";

import { type CSSProperties, useRef } from "react";

import type { Market } from "@fair-guess/kit/market";

import { formatCents } from "@/lib/format";
import { LOADING_HEIGHTS } from "@/lib/loading-shape";
import { type Span, spanLabel } from "@/lib/market-text";
import { chanceOfSpan } from "@/lib/range-choice";
import { useSwell } from "@/lib/use-swell";

import styles from "./ForecastField.module.css";

/** A column with almost no chance keeps this share of the height, so the row has no holes. */
const LOWEST_COLUMN = 0.02;

type Props = {
  /** Without one, the columns show the usual shape of a forecast. */
  market: Market | undefined;
  /** The range that opens into the next scene. */
  opening: Span;
  /** The range that names its price now, or `null`. */
  chosen: Span | null;
  /** The column on which the result lies now, or `null`. */
  result: number | null;
};

const isIn = (span: Span | null, column: number) =>
  span !== null && column >= span.first && column <= span.last;

/** A forecast over the whole width of the screen. */
export function ForecastField({ market, opening, chosen, result }: Props) {
  const field = useRef<HTMLDivElement>(null);
  const chances = market?.chances ?? LOADING_HEIGHTS;
  useSwell(field, chances.length);
  const highest = Math.max(...chances);
  const middle = (opening.first + opening.last) / 2;
  const heights = chances.map((chance) => Math.max(LOWEST_COLUMN, chance / highest));
  const nameOf = (span: Span) => market && spanLabel(market.source, chances.length, span);
  const pays = result !== null && isIn(chosen, result);
  return (
    <div ref={field} className={`${styles.field} ${chosen ? styles.hasPrice : ""}`} aria-hidden>
      {heights.map((height, i) => (
        <span
          key={i}
          className={`${styles.column} ${isIn(chosen, i) ? styles.isChosen : ""}`}
          data-opening={isIn(opening, i) || undefined}
          style={{ "--height": height, "--away": Math.abs(i - middle) / chances.length } as CSSProperties}
        />
      ))}
      {chosen && (
        <span
          className={`${styles.price} ${result === null ? "" : styles.isBelowResult}`}
          style={
            {
              "--at": ((chosen.first + chosen.last) / 2 + 0.5) / chances.length,
              "--height": Math.max(...heights.slice(chosen.first, chosen.last + 1)),
            } as CSSProperties
          }
        >
          {result === null ? (
            <>
              <b>{formatCents(chanceOfSpan(chances, chosen))}</b>
              {nameOf(chosen)}
            </>
          ) : (
            <>
              <b>{pays ? "Pays $1" : "Pays $0"}</b>
              Result: {nameOf({ first: result, last: result })}
            </>
          )}
        </span>
      )}
      {result !== null && (
        <span
          className={styles.result}
          style={{ "--at": (result + 0.5) / chances.length, "--height": heights[result] } as CSSProperties}
        />
      )}
    </div>
  );
}
