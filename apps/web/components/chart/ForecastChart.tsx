"use client";

import { type PointerEvent, useRef, useState } from "react";

import type { Source } from "@fair-guess/kit/market";

import { formatChance } from "@/lib/format";
import { type Span, spanLabel } from "@/lib/market-text";
import { axisLabels, placeOf } from "@/lib/range-choice";

import styles from "./ForecastChart.module.css";

type Props = {
  source: Source;
  chances: readonly number[];
  /** The ranges in colour. `null` leaves every column grey. */
  span: Span | null;
  /** Without it, the chart only shows the forecast. */
  onChange?: ((span: Span) => void) | undefined;
  /** A price or rate to mark, such as the present one. */
  mark?: { name: string; rate: number } | null;
  /** The columns grow with the flex column around the chart. */
  fillsHeight?: boolean;
};

/** A column with almost no chance keeps this height, so the row of columns has no holes. */
const LOWEST_COLUMN = 0.015;
/** A finger that moves this far sideways chooses ranges. */
const DRAG_PX = 8;

/** The whole forecast, with one column for each range. Dragging over the columns, or moving the two
    handles under them, chooses neighbouring ranges. */
export function ForecastChart(props: Props) {
  const { source, chances, span, onChange, mark = null, fillsHeight = false } = props;
  const count = chances.length;
  const highest = Math.max(...chances);
  /** The column where the pointer went down. */
  const anchor = useRef<number | null>(null);
  /** A finger on the columns that may still turn out to scroll the page. */
  const touch = useRef<{ x: number; column: number } | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const nameOf = (range: number) => spanLabel(source, count, { first: range, last: range });
  const markAt = mark && placeOf(source, count, mark.rate);

  function columnAt(event: PointerEvent<HTMLDivElement>): number {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    return Math.min(count - 1, Math.max(0, Math.floor(((event.clientX - left) / width) * count)));
  }

  function start(event: PointerEvent<HTMLDivElement>): void {
    const column = columnAt(event);
    setPointed(column);
    if (!onChange) return;
    if (event.pointerType === "touch") {
      touch.current = { x: event.clientX, column };
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    anchor.current = column;
    onChange({ first: column, last: column });
  }

  function follow(event: PointerEvent<HTMLDivElement>): void {
    const column = columnAt(event);
    setPointed(column);
    if (touch.current && Math.abs(event.clientX - touch.current.x) >= DRAG_PX) {
      anchor.current = touch.current.column;
      touch.current = null;
    }
    if (anchor.current === null) return;
    const next = { first: Math.min(anchor.current, column), last: Math.max(anchor.current, column) };
    if (next.first !== span?.first || next.last !== span.last) onChange?.(next);
  }

  /** A finger that did not move sideways was a tap. */
  function release(): void {
    if (touch.current) onChange?.({ first: touch.current.column, last: touch.current.column });
    stop();
  }

  /** The browser cancels a touch when it scrolls the page with it, and that must not choose anything. */
  function stop(): void {
    anchor.current = null;
    touch.current = null;
  }

  return (
    <div className={`${styles.chart} ${fillsHeight ? styles.fills : ""}`}>
      <div
        className={`${styles.columns} ${onChange ? styles.canChoose : ""}`}
        onPointerDown={start}
        onPointerMove={follow}
        onPointerUp={release}
        onPointerCancel={stop}
        onPointerLeave={() => setPointed(null)}
        aria-hidden
      >
        {chances.map((chance, i) => (
          <span key={i} className={span && i >= span.first && i <= span.last ? styles.isChosen : ""}>
            <span style={{ height: `${100 * Math.max(LOWEST_COLUMN, chance / highest)}%` }} />
          </span>
        ))}
        {mark && markAt !== null && (
          <span className={styles.mark} style={{ left: `${100 * markAt}%` }}>
            <span>{mark.name}</span>
          </span>
        )}
        {pointed !== null && (
          <span
            className={styles.tip}
            style={
              pointed < count / 2
                ? { left: `${(100 * pointed) / count}%` }
                : { right: `${100 - (100 * (pointed + 1)) / count}%` }
            }
          >
            <b>{formatChance(chances[pointed] ?? 0)}</b> {nameOf(pointed)}
          </span>
        )}
      </div>
      <div className={styles.track}>
        {span && (
          <span
            className={styles.fill}
            style={{
              left: `${(100 * span.first) / count}%`,
              right: `${100 - (100 * (span.last + 1)) / count}%`,
            }}
          />
        )}
        {span && onChange && (
          <>
            <input
              type="range"
              aria-label="Start of the range"
              aria-valuetext={nameOf(span.first)}
              min={0}
              max={count}
              value={span.first}
              onChange={(event) =>
                onChange({ ...span, first: Math.min(Number(event.target.value), span.last) })
              }
            />
            <input
              type="range"
              aria-label="End of the range"
              aria-valuetext={nameOf(span.last)}
              min={0}
              max={count}
              value={span.last + 1}
              onChange={(event) =>
                onChange({ ...span, last: Math.max(Number(event.target.value) - 1, span.first) })
              }
            />
          </>
        )}
      </div>
      <div className={styles.axis} aria-hidden>
        {axisLabels(source, count).map(({ at, text }) => (
          <span key={text} style={{ left: `${100 * at}%` }}>
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
