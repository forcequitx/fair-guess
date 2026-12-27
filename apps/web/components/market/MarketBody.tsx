"use client";

import { useSearchParams } from "next/navigation";
import { useRef } from "react";

import { stageOf } from "@fair-guess/kit/market";
import type { ListedMarket } from "@fair-guess/kit/market-json";

import { Activity } from "@/components/market/Activity";
import { ForecastPanel } from "@/components/market/ForecastPanel";
import { MarketCounter } from "@/components/market/MarketCounter";
import { MarketHeading } from "@/components/market/MarketHeading";
import { MarketRules } from "@/components/market/MarketRules";
import { OutcomeList } from "@/components/market/OutcomeList";
import { ResultPanel } from "@/components/market/ResultPanel";
import { PositionPanel } from "@/components/position/PositionPanel";
import { TradeTicket } from "@/components/trade/TradeTicket";
import { Tabs } from "@/components/ui/Tabs";
import type { Span } from "@/lib/market-text";
import { pickRange } from "@/lib/range-choice";
import { useOwnPosition } from "@/lib/stellar/own-account";
import type { TicketChoice } from "@/lib/ticket";
import { useMarketTime, useRate } from "@/lib/use-known-markets";
import { useMarketHistory } from "@/lib/use-market-history";
import { useTicket } from "@/lib/use-ticket";
import { useUrlChoice } from "@/lib/use-url-choice";

import styles from "./MarketView.module.css";

const INFO = ["rules", "activity"] as const;
const INFO_TABS = [
  { value: "rules", text: "Rules" },
  { value: "activity", text: "Activity" },
] as const;

/** Links to a market can choose the ranges, and open the ticket for a sale. */
function readStart(parameters: URLSearchParams, count: number): Partial<TicketChoice> {
  const action = parameters.get("action") === "sell" ? "sell" : "buy";
  const [first, last] = [Number(parameters.get("from") ?? NaN), Number(parameters.get("to") ?? NaN)];
  const isUsable = Number.isInteger(first) && Number.isInteger(last) && first >= 0 && first <= last;
  return isUsable && last < count ? { action, span: { first, last } } : {};
}

export function MarketBody({ market }: { market: ListedMarket }) {
  const parameters = useSearchParams();
  const now = useMarketTime();
  const rate = useRate(market.source);
  const position = useOwnPosition(market.id);
  const history = useMarketHistory(market);
  const events = history.value;
  const [info, chooseInfo] = useUrlChoice("info", INFO);
  const ticket = useTicket(market, position, now, readStart(parameters, market.chances.length));
  const isOpen = stageOf(market, now) === "open";
  const aside = useRef<HTMLDivElement>(null);

  /** On a phone the ticket is above the position, so a sale would start out of view. */
  function sell(span: Span): void {
    ticket.choose({ action: "sell", span });
    aside.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className={styles.parts}>
      <div className={styles.main}>
        <MarketHeading market={market} now={now} />
        <MarketCounter market={market} rate={rate} />
        <ForecastPanel
          market={market}
          events={events ?? []}
          rate={rate}
          now={now}
          chosen={isOpen ? ticket.span : null}
          onChoose={(span) => ticket.choose({ span })}
        />
      </div>
      <div ref={aside} className={styles.aside}>
        {isOpen ? (
          <TradeTicket market={market} ticket={ticket} now={now} />
        ) : (
          <ResultPanel market={market} now={now} />
        )}
      </div>
      <div className={styles.rest}>
        {position && (
          <PositionPanel market={market} position={position} now={now} onSell={isOpen ? sell : null} />
        )}
        <OutcomeList
          market={market}
          rate={rate}
          chosen={isOpen ? ticket.span : null}
          onPick={(range) => ticket.choose({ span: pickRange(ticket.span, range) })}
        />
        <section className={styles.info}>
          <Tabs label="About this market" options={INFO_TABS} chosen={info} onChoose={chooseInfo} />
          {info === "rules" ? (
            <MarketRules market={market} />
          ) : (
            <Activity
              market={market}
              events={events}
              hasFailed={history.hasFailed}
              onRetry={history.readAgain}
            />
          )}
        </section>
      </div>
    </div>
  );
}
