"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import type { Market } from "@fair-guess/kit/market";

import { ForecastChart } from "@/components/chart/ForecastChart";
import { AssetIcon } from "@/components/market/AssetIcon";
import { ClosingTime } from "@/components/market/ClosingTime";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { formatCents, formatChance, formatShortMoney } from "@/lib/format";
import { marketTitle, marketTopic, type Span, spanLabel, unitOf } from "@/lib/market-text";
import { chanceOfSpan, likelySpan } from "@/lib/range-choice";
import { useRate } from "@/lib/use-known-markets";

import styles from "./FeaturedMarket.module.css";

/** One market in a large card. A range chosen on its chart is taken along to the page of the market. */
export function FeaturedMarket({ market }: { market: Market }) {
  const { id, source, chances, volume } = market;
  const rate = useRate(source);
  const [picked, setPicked] = useState<Span | null>(null);
  const span = picked ?? likelySpan(chances, 0.5);
  const chance = chanceOfSpan(chances, span);
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <AssetIcon source={source} size="large" />
        <div>
          <p className={styles.topic}>{marketTopic(market)}</p>
          <h2 className={styles.title}>
            <Link href={`/markets/${id}`}>{marketTitle(market)}</Link>
          </h2>
        </div>
      </div>
      <div className={styles.parts}>
        <div className={styles.side}>
          <dl className={styles.choice}>
            <div className={styles.what}>
              <dt>Range</dt>
              <dd className={styles.range}>{spanLabel(source, chances.length, span)}</dd>
              <dd className={styles.unit}>{unitOf(source)}</dd>
            </div>
            <div>
              <dt>Chance</dt>
              <dd>{formatChance(chance)}</dd>
            </div>
          </dl>
          <ButtonLink href={`/markets/${id}?from=${span.first}&to=${span.last}` as Route} isWide>
            {`Buy at ${formatCents(chance)}`}
          </ButtonLink>
        </div>
        <ForecastChart
          source={source}
          chances={chances}
          span={span}
          onChange={setPicked}
          mark={rate === null ? null : { name: "Now", rate }}
        />
      </div>
      <p className={styles.foot}>
        <span>{formatShortMoney(volume)} Vol.</span>
        <span>
          <ClosingTime market={market} />
        </span>
      </p>
    </article>
  );
}
