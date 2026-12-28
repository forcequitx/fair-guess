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
  if (count === 1) return "At the close, the contract reads the price from Reflector.";
  const middle = count === 3 ? "middle one" : "average of the two in the middle";
  return `At the close, the contract reads the last ${count} prices from Reflector, five minutes apart, sorts them by size and uses the ${middle}.`;
}

/** What decides the market, when, and the numbers it was opened with. */
export function MarketRules({ market }: { market: Market }) {
  const { source, trading_ends_at: tradingEnds, closes_at: closes } = market;
  const { text, link }: { text: string; link: ReactNode } =
    source.kind === "price"
      ? {
          text: `${describePrice(market)} A range includes its lower end and not its upper end.`,
          link: (
            <ExternalLink href={contractUrl(source.feed === "currencies" ? CURRENCY_FEED : CRYPTO_FEED)}>
              View price source
            </ExternalLink>
          ),
        }
      : {
          text: "Polymarket decides the result. The Fair Guess server copies the winning range into the contract.",
          link: <ExternalLink href={polymarketUrl(source.page)}>View question on Polymarket</ExternalLink>,
        };

  return (
    <div className={styles.rules}>
      <p>
        The result falls into one of the ranges. Each share of a choice that includes it pays $1, and all
        other shares pay nothing. {text} Without a valid result, everyone gets back what they paid, fees
        included.
      </p>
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
