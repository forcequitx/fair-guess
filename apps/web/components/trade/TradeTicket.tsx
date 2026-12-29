"use client";

import Link from "next/link";

import type { ListedMarket } from "@fair-guess/kit/market-json";

import { AssetIcon } from "@/components/market/AssetIcon";
import { RangeSteps } from "@/components/trade/RangeSteps";
import { TicketOutcome } from "@/components/trade/TicketOutcome";
import { TradeButton } from "@/components/trade/TradeButton";
import { AmountField } from "@/components/ui/AmountField";
import { Chip } from "@/components/ui/Chip";
import { Tabs } from "@/components/ui/Tabs";
import { formatCents, formatMoney, formatNumber } from "@/lib/format";
import { marketTitle, spanLabel, unitOf } from "@/lib/market-text";
import { chanceOfSpan } from "@/lib/range-choice";
import { type OwnPositionRead, useOwnBalances } from "@/lib/stellar/own-account";
import { useQuote } from "@/lib/stellar/use-quote";
import type { Trading } from "@/lib/stellar/use-trade";
import { useAddress } from "@/lib/stellar/wallet";
import { parseNumber } from "@/lib/ticket";
import type { Ticket } from "@/lib/use-ticket";

import styles from "./TradeTicket.module.css";

type Props = {
  market: ListedMarket;
  ticket: Ticket;
  own: OwnPositionRead;
  trading: Trading;
  /** Unix seconds. */
  now: number;
};

const ACTIONS = [
  { value: "buy", text: "Buy" },
  { value: "sell", text: "Sell" },
] as const;
const AMOUNTS = [1, 5, 10, 100];
const PARTS = [
  { part: 0.25, text: "25%" },
  { part: 0.5, text: "50%" },
  { part: 1, text: "Max" },
];

/** Buys or sells shares that pay $1 when the result falls inside the chosen range. */
export function TradeTicket({ market, ticket, own, trading, now }: Props) {
  const address = useAddress();
  const { value: balances } = useOwnBalances();
  const { action, span, trade, held } = ticket;
  const { source, chances } = market;
  const name = spanLabel(source, chances.length, span);
  const chance = chanceOfSpan(chances, span);
  const isBuying = action === "buy";
  const quote = useQuote({
    market,
    trader: address,
    orders: trade?.estimate.orders ?? null,
    now,
  });

  function describeHeld(): string {
    if (own.isKnown) return `${formatNumber(held, 2)} available`;
    return own.hasFailed ? "Not available" : "Loading…";
  }

  return (
    <section className={styles.ticket} aria-label="Trade">
      <div className={styles.head}>
        <AssetIcon source={source} />
        <div className={styles.names}>
          <p className={styles.question}>{marketTitle(market)}</p>
          <p className={styles.choice}>
            {name} <span>{unitOf(source)}</span>
          </p>
        </div>
        <p className={styles.price}>{formatCents(chance)}</p>
      </div>
      <div className={styles.actions}>
        <Tabs
          label="Buy or sell"
          options={ACTIONS}
          chosen={action}
          onChoose={(next) => ticket.choose({ action: next })}
        />
      </div>
      <RangeSteps
        source={source}
        count={chances.length}
        span={span}
        onChange={(next) => ticket.choose({ span: next })}
      />
      <div>
        <AmountField
          label={isBuying ? "Amount" : "Shares"}
          note={isBuying ? balances && `${formatMoney(balances.usdc ?? 0n)} cash` : describeHeld()}
          sign={isBuying ? "$" : undefined}
          value={ticket.text}
          onChange={ticket.type}
          problem={isBuying || own.isKnown ? ticket.problem : null}
        />
        <div className={styles.chips}>
          {isBuying
            ? AMOUNTS.map((amount) => (
                <Chip
                  key={amount}
                  onClick={() => ticket.type(String((parseNumber(ticket.text) || 0) + amount))}
                >
                  {`+$${amount}`}
                </Chip>
              ))
            : PARTS.map(({ part, text }) => (
                <Chip key={text} onClick={() => ticket.typeHeld(part)}>
                  {text}
                </Chip>
              ))}
        </div>
      </div>
      {trade && (
        <TicketOutcome
          action={action}
          trade={trade}
          quote={quote?.ok ? quote.value : null}
          chance={{ now: chance, after: chanceOfSpan(trade.estimate.chances, span) }}
        />
      )}
      <TradeButton
        market={market}
        trading={trading}
        orders={trade?.estimate.orders ?? null}
        quote={quote}
        label={`${isBuying ? "Buy" : "Sell"} ${name}`}
        doneText={`${isBuying ? "Bought" : "Sold"} ${name}.`}
        onDone={() => ticket.type("")}
      />
      <p className={styles.terms}>
        The <Link href="/terms">terms</Link> apply to every trade.
      </p>
    </section>
  );
}
