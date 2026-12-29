import {
  kindOf,
  type Market,
  type MarketKind,
  type MarketStage,
  type PriceSource,
  type Source,
} from "@fair-guess/kit/market";
import { joinLabels } from "@fair-guess/kit/event-label";
import { rangeAt } from "@fair-guess/kit/ranges";
import { isRound, type Timeframe, timeframeOf } from "@fair-guess/kit/timeframe";

import { TOPIC_NAMES, topicOf } from "@/lib/event-topic";
import { formatClock, formatNumber, formatShortDay, formatShortMoney } from "@/lib/format";

/** Neighbouring ranges, chosen as one. */
export type Span = { first: number; last: number };

type Lifetime = Pick<Market, "source" | "opened_at" | "closes_at">;

const NAMES: Record<string, string> = {
  XLM: "Stellar (XLM)",
  BTC: "Bitcoin",
  ETH: "Ethereum",
  SOL: "Solana",
  MXN: "the Mexican peso",
  BRL: "the Brazilian real",
  CAD: "the Canadian dollar",
  EUR: "the euro",
  GBP: "the British pound",
};

const UNITS_PER_DOLLAR: Record<string, string> = {
  MXN: "pesos",
  BRL: "reais",
  CAD: "Canadian dollars",
};

export const KIND_NAMES: Record<MarketKind, string> = {
  currencies: "Currencies",
  crypto: "Crypto",
  events: "Events",
};

export const TIMEFRAME_TEXT: Record<Timeframe, string> = {
  "5m": "5 min",
  "10m": "10 min",
  "15m": "15 min",
  "1h": "1 hour",
  "1d": "1 day",
  "1w": "1 week",
  "2w": "2 weeks",
  "1mo": "1 month",
};

const MOST_DECIMALS = 7;

/** The name of a coin or a currency outside a sentence, such as "Mexican peso". */
export function assetName(asset: string): string {
  const name = (NAMES[asset] ?? asset).replace(/^the /, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The question that a market answers, such as "Where will Bitcoin be on Jan 1?" */
export function marketTitle(market: Lifetime): string {
  const { source, closes_at: closes } = market;
  if (source.kind === "event") return source.title;
  /** A round closes on the day it opens, so its title names the time instead of the day. */
  const when = isRound(market) ? `at ${formatClock(closes)}` : `on ${formatShortDay(closes)}`;
  return `Where will ${NAMES[source.asset] ?? source.asset} be ${when}?`;
}

/** The part of the site that a market belongs to, such as "5 min" or "Weather". */
export function partText(market: Lifetime): string {
  const { source } = market;
  return source.kind === "event" ? TOPIC_NAMES[topicOf(source)] : TIMEFRAME_TEXT[timeframeOf(market)];
}

/** The kind of a market and what it follows, such as "Crypto · BTC/USD · 5 min" or "Events · Weather". */
export function marketTopic(market: Lifetime): string {
  const { source } = market;
  const kind = KIND_NAMES[kindOf(source)];
  if (source.kind === "event") return `${kind} · ${partText(market)}`;
  const pair = source.inverted ? `USD/${source.asset}` : `${source.asset}/USD`;
  return `${kind} · ${pair} · ${partText(market)}`;
}

/** How much was traded, such as "$120 Vol.". An open market without a trade names its pool instead, which
    is there to trade with from the start. */
export function volumeText({ status, volume, backing }: Market): string {
  const isUntouched = status === "open" && volume === 0n;
  return isUntouched ? `${formatShortMoney(backing)} pool` : `${formatShortMoney(volume)} Vol.`;
}

/** The name of a market on the server, which does not know the time zone of the visitor. So a round is
    named by its length, such as "Bitcoin, 15 min market". */
export function titleWithoutTime(market: Lifetime): string {
  const { source } = market;
  if (source.kind === "event" || !isRound(market)) return marketTitle(market);
  return `${assetName(source.asset)}, ${partText(market)} market`;
}

/** What the numbers of a market count. */
export function unitOf(source: Source): string {
  if (source.kind === "event") return source.unit;
  if (!source.inverted) return "US dollars";
  return `${UNITS_PER_DOLLAR[source.asset] ?? source.asset} per dollar`;
}

/** Prices are written with a dollar sign. Every other number needs its unit beside it. */
function currencySignOf(source: Source): string {
  return source.kind === "price" && !source.inverted ? "$" : "";
}

function usualDecimals(rate: number): number {
  if (rate >= 1_000) return 0;
  return rate >= 1 ? 4 : 5;
}

/** Today's price or rate of an asset, where no market gives it a number of digits. */
export function formatAssetRate({ inverted }: Pick<PriceSource, "inverted">, rate: number): string {
  return `${inverted ? "" : "$"}${formatNumber(rate, usualDecimals(rate))}`;
}

/** Today's price or rate, with at least as many digits as the edges of the ranges. */
export function formatRate(source: Source, rate: number): string {
  const usual = usualDecimals(rate);
  const decimals = source.kind === "price" ? Math.max(usual, decimalsForStep(source.step)) : usual;
  return `${currencySignOf(source)}${formatNumber(rate, decimals)}`;
}

/** The fewest decimals that write every edge of these ranges exactly. */
function decimalsForStep(step: number): number {
  for (let decimals = 0; decimals < MOST_DECIMALS; decimals++) {
    if (Math.abs(Number(step.toFixed(decimals)) - step) < step / 1_000) return decimals;
  }
  return MOST_DECIMALS;
}

/** Writes the edge of a range, such as 19.50 or $94,000. */
export function formatEdge(source: PriceSource, edge: number): string {
  return `${currencySignOf(source)}${formatNumber(edge, decimalsForStep(source.step))}`;
}

/** Names neighbouring ranges as one, such as "19.00 – 20.50", "Below 18.00" or "300-399". */
export function spanLabel(source: Source, count: number, { first, last }: Span): string {
  if (source.kind === "event") {
    return joinLabels(source.labels[first] ?? "", source.labels[last] ?? "");
  }
  const { low } = rangeAt(source, count, first);
  const { high } = rangeAt(source, count, last);
  const write = (edge: number) => formatEdge(source, edge);
  if (low === null && high === null) return "Any result";
  if (low === null) return `Below ${write(high ?? 0)}`;
  return high === null ? `${write(low)} or more` : `${write(low)} – ${write(high)}`;
}

export const STAGE_TEXT: Record<MarketStage, string> = {
  open: "Open",
  closing: "Trading closed",
  waiting: "Awaiting result",
  settled: "Settled",
  refunded: "Refunded",
};
