import Link from "next/link";

import { kindOf, type Market, stageOf } from "@fair-guess/kit/market";

import { AssetIcon } from "@/components/market/AssetIcon";
import { StageMark } from "@/components/market/StageMark";
import { partOf } from "@/lib/market-list";
import { marketTitle, marketTopic } from "@/lib/market-text";
import { isOurs } from "@/lib/our-markets";

import styles from "./MarketHeading.module.css";

export function MarketHeading({ market, now }: { market: Market; now: number }) {
  const { source } = market;
  return (
    <div className={styles.heading}>
      <AssetIcon source={source} size="large" />
      <div>
        <p className={styles.path}>
          <Link href={`/markets?kind=${kindOf(source)}&only=${partOf(market)}`}>{marketTopic(market)}</Link>
          <StageMark stage={stageOf(market, now)} />
          {!isOurs(market) && <span>Community</span>}
        </p>
        <h1>{marketTitle(market)}</h1>
      </div>
    </div>
  );
}
