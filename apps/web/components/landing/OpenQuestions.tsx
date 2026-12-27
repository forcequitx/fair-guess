"use client";

import { ArrowRightIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { CSSProperties } from "react";

import { ForecastColumns } from "@/components/landing/ForecastColumns";
import { OpenQuestionSkeleton } from "@/components/landing/OpenQuestionSkeleton";
import { AssetIcon } from "@/components/market/AssetIcon";
import { Placeholder } from "@/components/ui/Placeholder";
import { formatChance } from "@/lib/format";
import { openQuestions, useLandingMarkets } from "@/lib/landing-markets";
import { marketTitle, spanLabel, unitOf } from "@/lib/market-text";
import { chanceOfSpan, likelySpan } from "@/lib/range-choice";

import styles from "./OpenQuestions.module.css";

/** The coloured columns have at least this chance together. */
const LIKELY = 0.5;
const MOST_CARDS = 4;

/** The most traded open markets as cards that pile up while the page scrolls. The forecast of each comes with it: it
    rises, falls or grows, by the colour of the card. */
export function OpenQuestions() {
  const { list, hasFailed } = useLandingMarkets();
  const markets = list ? openQuestions(list).slice(0, MOST_CARDS) : [];
  if (markets.length === 0) {
    return (
      <div className={styles.empty}>
        {list || hasFailed ? (
          <Placeholder
            icon={<WarningCircleIcon size={28} aria-hidden />}
            text={list ? "No open markets right now" : "The markets could not be loaded"}
          />
        ) : (
          <OpenQuestionSkeleton />
        )}
      </div>
    );
  }
  return (
    <ul className={styles.pile} style={{ "--count": markets.length } as CSSProperties}>
      {markets.map((market, place) => {
        const { id, source, chances } = market;
        const span = likelySpan(chances, LIKELY);
        return (
          <li key={id} style={{ "--place": place } as CSSProperties}>
            <Link
              href={`/markets/${id}?from=${span.first}&to=${span.last}`}
              className={styles.card}
              data-mouse-scene
            >
              <span className={styles.words}>
                <span className={styles.question}>
                  <AssetIcon source={source} />
                  {marketTitle(market)}
                </span>
                <span className={styles.answer}>
                  <b>{spanLabel(source, chances.length, span)}</b>
                  <span>
                    {unitOf(source)}, {formatChance(chanceOfSpan(chances, span))} chance
                  </span>
                </span>
              </span>
              <ForecastColumns chances={chances} chosen={span} className={styles.forecast} />
              <span className={styles.arrow}>
                <ArrowRightIcon size={24} weight="bold" aria-hidden />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
