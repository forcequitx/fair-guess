"use client";

import { type CSSProperties, type PointerEvent, useState } from "react";

import type { ChancePoint } from "@/lib/chance-history";
import { formatChance, formatClock, formatShortDay, formatTime } from "@/lib/format";

import styles from "./ChanceChart.module.css";

type Props = {
  /** Oldest first. The last one is the present. */
  points: readonly ChancePoint[];
  /** The ranges with a line, at most four, from the lowest to the highest. */
  ranges: readonly number[];
  nameOf: (range: number) => string;
};

const DAY = 24 * 60 * 60;
/** The lines are drawn in a box of this size, which is then stretched over the chart. */
const [WIDTH, HEIGHT] = [1_000, 1_000];
const STEPS = 4;
/** Percent between two grid lines. */
const STEP_SIZES = [1, 2, 5, 10, 15, 20, 25];
const TIME_LABELS = [0, 1 / 3, 2 / 3, 1];
/** Past this share of the width, the box with the numbers opens to the left of the pointer. */
const TURNING_POINT = 0.6;

const colorOf = (line: number) => ({ "--color": `var(--series-${line + 1})` }) as CSSProperties;

/** How likely a few ranges were at each moment. A line keeps its height until the next trade. */
export function ChanceChart({ points, ranges, nameOf }: Props) {
  const [pointed, setPointed] = useState<number | null>(null);
  const start = points[0]?.time ?? 0;
  const end = points.at(-1)?.time ?? 1;
  const length = Math.max(1, end - start);
  const highest = 100 * Math.max(...points.flatMap(({ chances }) => ranges.map((i) => chances[i] ?? 0)));
  const step = STEP_SIZES.find((size) => size * STEPS > highest) ?? 25;
  const shareOfTime = (time: number) => (time - start) / length;
  const heightOf = (chance: number) => Math.min(1, (100 * chance) / (step * STEPS));

  function pathOf(range: number): string {
    return points
      .map(({ time, chances }, i) => {
        const x = (shareOfTime(time) * WIDTH).toFixed(1);
        const y = ((1 - heightOf(chances[range] ?? 0)) * HEIGHT).toFixed(1);
        return i === 0 ? `M${x} ${y}` : `H${x}V${y}`;
      })
      .join("");
  }

  function writeTime(time: number): string {
    if (length <= DAY) return formatClock(time);
    return length < 5 * DAY ? formatTime(time) : formatShortDay(time);
  }

  function follow(event: PointerEvent<HTMLDivElement>): void {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setPointed(Math.min(1, Math.max(0, (event.clientX - left) / width)));
  }

  /** The first minutes of a market have fewer different times than labels. */
  const times = [...new Set(TIME_LABELS.map((share) => writeTime(start + share * length)))];
  const pointedTime = pointed === null ? null : start + pointed * length;
  const shown = pointedTime === null ? null : points.findLast(({ time }) => time <= pointedTime);

  return (
    <div className={styles.chart} aria-hidden>
      <div
        className={styles.plot}
        onPointerDown={follow}
        onPointerMove={follow}
        onPointerLeave={() => setPointed(null)}
      >
        {Array.from({ length: STEPS + 1 }, (_, i) => (
          <div key={i} className={styles.grid} style={{ bottom: `${(100 * i) / STEPS}%` }}>
            <span>{i * step}%</span>
          </div>
        ))}
        <svg className={styles.lines} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
          {ranges.map((range, line) => (
            <path key={range} d={pathOf(range)} style={colorOf(line)} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {ranges.map((range, line) => (
          <span
            key={range}
            className={styles.dot}
            style={{
              ...colorOf(line),
              left: `${100 * (pointed ?? 1)}%`,
              bottom: `${100 * heightOf((shown ?? points.at(-1))?.chances[range] ?? 0)}%`,
            }}
          />
        ))}
        {pointed !== null && pointedTime !== null && shown && (
          <>
            <span className={styles.crosshair} style={{ left: `${100 * pointed}%` }} />
            <div
              className={styles.tip}
              style={
                pointed > TURNING_POINT
                  ? { right: `calc(${100 * (1 - pointed)}% + 12px)` }
                  : { left: `calc(${100 * pointed}% + 12px)` }
              }
            >
              <span className={styles.when}>{formatTime(pointedTime)}</span>
              {ranges.map((range, line) => (
                <span key={range} className={styles.value} style={colorOf(line)}>
                  <b>{formatChance(shown.chances[range] ?? 0)}</b> {nameOf(range)}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <div className={styles.times}>
        {times.map((time) => (
          <span key={time}>{time}</span>
        ))}
      </div>
    </div>
  );
}
