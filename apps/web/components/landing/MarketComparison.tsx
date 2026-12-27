import type { CSSProperties } from "react";

import { YES_NO_RANGES, YES_NO_VIEW } from "@/lib/yes-no-question";

import styles from "./MarketComparison.module.css";

const COUNT = YES_NO_RANGES.length;
/** The column that the others rise after. */
const MIDDLE = YES_NO_VIEW.first + YES_NO_VIEW.trades / 2;

/** The same question on both kinds of market. The film sets `--sides`, `--markets`, `--view` and `--move`,
    each from 0 to 1. Without them, everything is there at once. */
export function MarketComparison() {
  return (
    <div className={styles.scene}>
      <div className={styles.head}>
        <h2>One question, two kinds of market</h2>
        <p>How often will Elon Musk post in a week?</p>
      </div>

      <div className={styles.sides}>
        <section className={`${styles.side} ${styles.many}`}>
          <h3>
            Prediction market <span>Polymarket</span>
          </h3>
          <div className={styles.markets} aria-hidden>
            {YES_NO_RANGES.map(({ name, isInView }, i) => (
              <span
                key={name}
                className={`${styles.market} ${isInView ? styles.isInView : ""}`}
                style={{ "--place": i / COUNT, "--turn": i - YES_NO_VIEW.first } as CSSProperties}
              >
                <b>{name}</b>
                <i>Yes</i>
                <i>No</i>
              </span>
            ))}
          </div>
          <ol className={styles.facts}>
            <li>
              <b>{COUNT}</b> separate yes/no markets
            </li>
            <li>
              <b>{YES_NO_VIEW.trades}</b> trades to cover {YES_NO_VIEW.name}
            </li>
            <li>
              <b>1</b> price moves with a trade
            </li>
          </ol>
        </section>

        <section className={`${styles.side} ${styles.one}`}>
          <h3>
            Distribution market <span>Fair Guess</span>
          </h3>
          <div className={styles.forecast} aria-hidden>
            {YES_NO_RANGES.map(({ name, before, after, isInView }, i) => (
              <span
                key={name}
                className={isInView ? styles.isInView : ""}
                style={
                  {
                    "--before": before,
                    "--after": after,
                    "--away": Math.abs(i + 0.5 - MIDDLE) / COUNT,
                  } as CSSProperties
                }
              />
            ))}
          </div>
          <ol className={styles.facts}>
            <li>
              <b>1</b> market with one pool
            </li>
            <li>
              <b>1</b> trade to cover {YES_NO_VIEW.name}
            </li>
            <li>
              <b>{COUNT}</b> prices move with a trade
            </li>
          </ol>
        </section>
      </div>
      <p className={styles.source}>Ranges and prices: Polymarket, December 26, 2026</p>
    </div>
  );
}
