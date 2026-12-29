"use client";

import { useLayoutEffect, useRef } from "react";

import type { Market } from "@fair-guess/kit/market";
import { rangeAt } from "@fair-guess/kit/ranges";

import { OutcomeRow } from "@/components/market/OutcomeRow";
import { likeliest } from "@/lib/chance-history";
import { type Span, spanLabel, unitOf } from "@/lib/market-text";

import styles from "./OutcomeList.module.css";

type Props = {
  market: Market;
  /** Today's price or rate, if the market follows one. */
  rate: number | null;
  /** The ranges chosen in the ticket. `null` once trading has stopped. */
  chosen: Span | null;
  onPick: (range: number) => void;
};

/** Every range with its chance, from the lowest to the highest. */
export function OutcomeList({ market, rate, chosen, onPick }: Props) {
  const { source, chances, status, result } = market;
  const count = chances.length;
  const highest = Math.max(...chances);
  const list = useRef<HTMLUListElement>(null);

  /** The list opens at the likeliest range. Later trades must not move it under the pointer. */
  useLayoutEffect(() => {
    const [middle = 0] = likeliest(chances, 1);
    const box = list.current;
    const rows = box?.querySelectorAll("li");
    if (!box || !rows?.[0]) return;
    const above = Math.floor(box.clientHeight / rows[0].clientHeight / 2);
    box.scrollTop = (rows[Math.max(0, middle - above)]?.offsetTop ?? 0) - rows[0].offsetTop;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the list appears
  }, []);

  function holdsRate(range: number): boolean {
    if (source.kind === "event" || rate === null || status !== "open") return false;
    const { low, high } = rangeAt(source, count, range);
    return (low === null || rate >= low) && (high === null || rate < high);
  }

  return (
    <section>
      <div className={styles.names} aria-hidden>
        <span>Range</span>
        <span>Chance</span>
      </div>
      <ul ref={list} className={`slim-scroll ${styles.list}`} tabIndex={chosen ? undefined : 0}>
        {chances.map((chance, range) => (
          <li key={range}>
            <OutcomeRow
              name={spanLabel(source, count, { first: range, last: range })}
              note={
                holdsRate(range)
                  ? `Holds the current ${source.kind === "price" && source.inverted ? "rate" : "price"}`
                  : unitOf(source)
              }
              chance={chance}
              share={chance / highest}
              isChosen={chosen !== null && range >= chosen.first && range <= chosen.last}
              isWinner={status === "settled" && range === result}
              onPick={chosen && (() => onPick(range))}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
