import type { ReactNode } from "react";

import { CRYPTO_FEED, CURRENCY_FEED } from "@fair-guess/kit/addresses";
import type { Market } from "@fair-guess/kit/market";
import { pricesUsed } from "@fair-guess/kit/price-market";

import { ExternalLink } from "@/components/ui/ExternalLink";
import { Facts } from "@/components/ui/Facts";
import { contractUrl, polymarketUrl } from "@/lib/explorer";
import { formatMoney, formatTime } from "@/lib/format";
import { formatRate, unitOf } from "@/lib/market-text";
import { CONTRACT_ID } from "@/lib/stellar/config";

import styles from "./MarketRules.module.css";

function describePrice({ opened_at: opened, closes_at: closes }: Market): string {
  const count = pricesUsed(closes - opened);
  if (count === 1) return "The result is Reflector's price at the close.";
  return `The result is the median of ${count} Reflector prices.`;
}

/** What decides the market, when, and the numbers it was opened with. */
export function MarketRules({ market }: { market: Market }) {
  const { source, trading_ends_at: tradingEnds, closes_at: closes } = market;
  const { text, link }: { text: string; link: ReactNode } =
    source.kind === "price"
      ? {
          text: describePrice(market),
          link: (
            <ExternalLink href={contractUrl(source.feed === "currencies" ? CURRENCY_FEED : CRYPTO_FEED)}>
              View price source
            </ExternalLink>
          ),
        }
      : {
          text: "The Fair Guess server copies it from Polymarket.",
          link: <ExternalLink href={polymarketUrl(source.page)}>View question on Polymarket</ExternalLink>,
        };

  return (
    <div className={styles.rules}>
      <p>Each share pays $1 if the result is in its range. {text} Without one, everyone is refunded.</p>
      {link}
      <Facts
        facts={[
          { name: "Opened", value: formatTime(market.opened_at) },
          { name: "Trading stops", value: formatTime(tradingEnds) },
          { name: "Result", value: formatTime(closes) },
          ...(source.kind === "price"
            ? [
                {
                  name: "At the opening",
                  value: `${formatRate(source, source.opening_rate)} ${unitOf(source)}`,
                },
              ]
            : []),
          { name: "Liquidity pool", value: formatMoney(market.backing) },
          { name: "Traders", value: market.traders },
          {
            name: "Contract",
            value: <ExternalLink href={contractUrl(CONTRACT_ID)}>View on Stellar</ExternalLink>,
          },
        ]}
      />
    </div>
  );
}
