"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import type { Market } from "@fair-guess/kit/market";

import { ForecastChart } from "@/components/chart/ForecastChart";
import { ForecastWithFacts } from "@/components/chart/ForecastWithFacts";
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
      <ForecastWithFacts
        facts={[
          { name: `Range, ${unitOf(source)}`, value: spanLabel(source, chances.length, span) },
          { name: "Chance", value: formatChance(chance) },
        ]}
        action={
          <ButtonLink href={`/markets/${id}?from=${span.first}&to=${span.last}` as Route} isWide>
            {`Buy at ${formatCents(chance)}`}
          </ButtonLink>
        }
        foot={[`${formatShortMoney(volume)} Vol.`, <ClosingTime key="closing" market={market} />]}
      >
        <ForecastChart
          source={source}
          chances={chances}
          span={span}
          onChange={setPicked}
          mark={rate === null ? null : { name: "Now", rate }}
          fillsHeight
        />
      </ForecastWithFacts>
    </article>
  );
}
