"use client";

import { type Market, stageOf } from "@fair-guess/kit/market";

import { formatTime } from "@/lib/format";
import { formatRate, spanLabel, STAGE_TEXT, unitOf } from "@/lib/market-text";
import { useNow } from "@/lib/use-now";

import styles from "./MarketCounter.module.css";

const [MINUTE, HOUR, DAY] = [60, 60 * 60, 24 * 60 * 60];

/** The number that the market follows, and the time until trading stops or the result is due. `rate` is
    `null` while the feed has none, and always for events. */
export function MarketCounter({ market, rate }: { market: Market; rate: number | null }) {
  const now = useNow();
  const { source, result, closing_rate: closingRate, chances } = market;
  const stage = stageOf(market, now);
  const isSettled = stage === "settled";
  const isTrading = stage === "open";
  const left = Math.max(0, (isTrading ? market.trading_ends_at : market.closes_at) - now);
  const tiles = [
    { name: "Days", value: Math.floor(left / DAY) },
    { name: "Hrs", value: Math.floor((left % DAY) / HOUR) },
    { name: "Min", value: Math.floor((left % HOUR) / MINUTE) },
    { name: "Sec", value: left % MINUTE },
  ];

  function describe(): { name: string; value: string } | null {
    if (isSettled && source.kind === "event") {
      return { name: "Result", value: spanLabel(source, chances.length, { first: result, last: result }) };
    }
    if (isSettled) return { name: "Closing rate", value: formatRate(source, closingRate) };
    if (source.kind === "event") return null;
    return {
      name: source.inverted ? "Current rate" : "Current price",
      value: rate === null ? "–" : formatRate(source, rate),
    };
  }

  const number = describe();
  return (
    <div className={styles.counter}>
      {number && (
        <div>
          <p className={styles.name}>{number.name}</p>
          <p className={styles.number}>
            {number.value} <span>{unitOf(source)}</span>
          </p>
        </div>
      )}
      {stage === "waiting" && (
        <div>
          <p className={styles.name}>Closed {formatTime(market.closes_at)}</p>
          <p className={styles.number}>{STAGE_TEXT.waiting}</p>
        </div>
      )}
      {(stage === "open" || stage === "closing") && (
        <div className={styles.time}>
          <p className={styles.name}>{isTrading ? "Trading ends in" : "Result in"}</p>
          <dl className={styles.tiles}>
            {tiles.map(({ name, value }) => (
              <div key={name}>
                <dd>{value}</dd>
                <dt>{name}</dt>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
