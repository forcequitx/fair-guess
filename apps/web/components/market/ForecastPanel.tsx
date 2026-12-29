"use client";

import { ClockIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";

import type { Market } from "@fair-guess/kit/market";

import { ChanceChart } from "@/components/chart/ChanceChart";
import { ChanceChartSkeleton } from "@/components/chart/ChanceChartSkeleton";
import { ChartLegend } from "@/components/chart/ChartLegend";
import { ForecastChart } from "@/components/chart/ForecastChart";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Placeholder } from "@/components/ui/Placeholder";
import { Segments } from "@/components/ui/Segments";
import type { HistoryEvent } from "@/lib/api";
import { CHART_SPANS, chancePoints, likeliest, usefulSpans } from "@/lib/chance-history";
import { formatChance, formatMoney, formatTime } from "@/lib/format";
import { type Span, spanLabel } from "@/lib/market-text";
import { chanceOfSpan, halvesOf, likelySpan } from "@/lib/range-choice";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./ForecastPanel.module.css";

const LINES_SHOWN = 4;
const VIEWS = ["forecast", "history"] as const;
const VIEW_OPTIONS = [
  { value: "forecast", text: "Forecast" },
  { value: "history", text: "Over time" },
] as const;

type Props = {
  market: Market;
  /** `undefined` while they load. */
  events: readonly HistoryEvent[] | undefined;
  hasFailed: boolean;
  onRetry: () => void;
  /** Today's price or rate, if the market follows one. */
  rate: number | null;
  /** Unix seconds. */
  now: number;
  /** The ranges chosen in the ticket. `null` once trading has stopped. */
  chosen: Span | null;
  onChoose: (span: Span) => void;
};

/** The forecast of the whole market, on which a range is chosen, or how it moved until now. */
export function ForecastPanel(props: Props) {
  const { market, events, hasFailed, onRetry, rate, now, chosen, onChoose } = props;
  const [view, chooseView] = useUrlChoice("view", VIEWS);
  const [length, chooseLength] = useUrlChoice("chart", CHART_SPANS);
  const { source, chances, volume, status, result, closing_rate: closingRate, closes_at: closes } = market;
  const isSettled = status === "settled";
  const span = chosen ?? (isSettled ? { first: result, last: result } : likelySpan(chances, 0.5));
  const { lower, upper } = halvesOf(chances);
  const choices = [
    { text: "Likely 50%", span: likelySpan(chances, 0.5) },
    { text: "Likely 80%", span: likelySpan(chances, 0.8) },
    { text: "Lower half", span: lower },
    { text: "Upper half", span: upper },
  ];
  const markOf = () => {
    if (isSettled) return { name: "Result", rate: closingRate };
    return rate === null ? null : { name: "Now", rate };
  };

  /** From the lowest range to the highest, so that a line keeps its colour when the order changes. */
  const lines = likeliest(chances, LINES_SHOWN).toSorted((a, b) => a - b);
  const nameOf = (range: number) => spanLabel(source, chances.length, { first: range, last: range });
  const lengths = usefulSpans(market, now);
  const shownLength = lengths.includes(length) ? length : "all";

  return (
    <div className={styles.panel}>
      {view === "forecast" ? (
        <>
          <div className={styles.head}>
            <p className={styles.chosen}>
              <span>{chosen ? "Chosen range" : isSettled ? "Result" : "Likely range"}</span>
              {spanLabel(source, chances.length, span)}
            </p>
            {!isSettled && (
              <p className={styles.chosen}>
                <span>Chance</span>
                {formatChance(chanceOfSpan(chances, span))}
              </p>
            )}
          </div>
          <ForecastChart
            source={source}
            chances={chances}
            span={span}
            onChange={chosen ? onChoose : undefined}
            mark={markOf()}
          />
          {chosen && (
            <div className={styles.choices} role="group" aria-label="Quick choices">
              {choices.map((choice) => (
                <Chip
                  key={choice.text}
                  isChosen={choice.span.first === span.first && choice.span.last === span.last}
                  onClick={() => onChoose(choice.span)}
                >
                  {choice.text}
                </Chip>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <ChartLegend lines={lines.map((range) => ({ name: nameOf(range), chance: chances[range] ?? 0 }))} />
          {events ? (
            <ChanceChart
              points={chancePoints(market, events, shownLength, now)}
              ranges={lines}
              nameOf={nameOf}
            />
          ) : hasFailed ? (
            <Placeholder
              icon={<WarningCircleIcon size={24} aria-hidden />}
              text="The history could not be loaded"
              action={
                <Button variant="secondary" onClick={onRetry}>
                  Try again
                </Button>
              }
            />
          ) : (
            <ChanceChartSkeleton />
          )}
          <div className={styles.choices} role="group" aria-label="Time shown in the chart">
            {lengths.toReversed().map((option) => (
              <Chip key={option} isChosen={option === shownLength} onClick={() => chooseLength(option)}>
                {option.toUpperCase()}
              </Chip>
            ))}
          </div>
        </>
      )}
      <div className={styles.foot}>
        <p className={styles.facts}>
          <b>{formatMoney(volume)} Vol.</b>
          <span>
            <ClockIcon size={16} aria-hidden /> Result {formatTime(closes)}
          </span>
        </p>
        <Segments label="View of the forecast" options={VIEW_OPTIONS} chosen={view} onChoose={chooseView} />
      </div>
    </div>
  );
}
