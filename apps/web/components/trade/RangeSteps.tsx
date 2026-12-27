import { MinusIcon, PlusIcon } from "@phosphor-icons/react/ssr";

import { endsOf } from "@fair-guess/kit/event-label";
import type { Source } from "@fair-guess/kit/market";
import { rangeAt } from "@fair-guess/kit/ranges";

import { formatEdge, type Span } from "@/lib/market-text";

import styles from "./RangeSteps.module.css";

const OPEN_END = "No limit";

type Props = {
  source: Source;
  /** How many ranges the market has. */
  count: number;
  span: Span;
  onChange: (span: Span) => void;
};

/** The two ends of the chosen range, each with a button to move it one step down or up. */
export function RangeSteps({ source, count, span, onChange }: Props) {
  const { first, last } = span;

  function nameOf(end: "low" | "high"): string {
    const range = end === "low" ? first : last;
    if (source.kind === "event") {
      const label = source.labels[range] ?? "";
      const ends = endsOf(label);
      return ends ? (ends[end] ?? OPEN_END) : label;
    }
    const edge = rangeAt(source, count, range)[end];
    return edge === null ? OPEN_END : formatEdge(source, edge);
  }

  const ends = [
    {
      text: "From",
      value: nameOf("low"),
      down: first > 0 ? { first: first - 1, last } : null,
      up: first < last ? { first: first + 1, last } : null,
    },
    {
      text: "To",
      value: nameOf("high"),
      down: last > first ? { first, last: last - 1 } : null,
      up: last < count - 1 ? { first, last: last + 1 } : null,
    },
  ];

  return (
    <div className={styles.ends}>
      {ends.map(({ text, value, down, up }) => (
        <div key={text} className={styles.end} role="group" aria-label={`${text}: ${value}`}>
          <span className={styles.name}>{text}</span>
          <button
            type="button"
            className={styles.step}
            aria-label={`${text}: lower`}
            disabled={!down}
            onClick={() => down && onChange(down)}
          >
            <MinusIcon size={14} weight="bold" aria-hidden />
          </button>
          <span className={styles.value}>{value}</span>
          <button
            type="button"
            className={styles.step}
            aria-label={`${text}: higher`}
            disabled={!up}
            onClick={() => up && onChange(up)}
          >
            <PlusIcon size={14} weight="bold" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
