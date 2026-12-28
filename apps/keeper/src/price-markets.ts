import { readLatestRate } from "@fair-guess/kit/feed";
import { type Market, stageOf } from "@fair-guess/kit/market";
import { createPriceMarkets, refund, settle, settleMany } from "@fair-guess/kit/operation";
import { readSettleable } from "@fair-guess/kit/read";
import type { Wallet } from "@fair-guess/service-kit/wallet";

import { chain, hasMoney, perform } from "./accounts.ts";
import type { IsResting, Next } from "./lane.ts";
import { nextPayment } from "./payments.ts";
import { type DueKind, dueKinds, nextOpening, priceMarketTerms } from "./price-schedule.ts";
import { readUnfinished } from "./unfinished.ts";

/** Times are in seconds. Reflector publishes the last price of a market 24 to 45 seconds after its close. */
const FIRST_PRICE_WAIT = 20;
/** From then on, a market that still cannot be settled is tried alone, which gives the reason. */
const LATE_PRICE_WAIT = 2 * 60;
/** The contract lets anyone refund a market when a price is still missing after this long. */
const MISSING_PRICE_WAIT = 60 * 60;
/** The contract allows a little more. */
const OLDEST_PRICE = 14 * 60;
const LONGEST_IDLE = 30;
/** A running keeper settles and pays sooner, so a helper does not send the same transactions beside it. */
const HELPER_WAIT = 5 * 60;

/** One transaction settles this many markets well within the limits of the network. */
const SETTLED_TOGETHER = 10;
/** The events of one transaction may take 16 KB, and a new market takes a little over 1 KB of it. */
const OPENED_TOGETHER = 8;

/** When each market that was opened here closes, by its name. The RPC server can answer for a while without
    knowing a new market, and must not lead to a second one. */
const opened = new Map<string, number>();

/** Markets that were refused alone because a price is missing. Nothing changes until they can be refunded,
    unless the price still comes, and then they are settled together with others. */
const withoutPrice = new Set<number>();

/** The work of the keeper's account: results first, then new markets, then payments. Within these, its own
    markets and those on events come before the markets of strangers, who could open any number of them. */
export async function nextKeeperJob(keeper: Wallet, isResting: IsResting): Promise<Next> {
  const markets = await readUnfinished();
  const now = Math.floor(Date.now() / 1000);
  const priced = markets.filter(({ source }) => source.kind === "price");
  const closed = closedFor(FIRST_PRICE_WAIT, priced, now);
  const isOwn = ({ creator, source }: Market) => creator === keeper.address || source.kind === "event";
  const isOther = (market: Market) => !isOwn(market);
  /** Prices can be read for less than a day, so every result comes before any payment. */
  const job =
    (await nextResult(keeper, closed.filter(isOwn), now, isResting)) ??
    (await nextOpenings(keeper, priced, now, isResting)) ??
    (await nextResult(keeper, closed.filter(isOther), now, isResting)) ??
    nextPayment(keeper, markets.filter(isOwn), isResting) ??
    nextPayment(keeper, markets.filter(isOther), isResting);
  if (job) return job;

  const moments = [
    now + LONGEST_IDLE,
    nextOpening(priced, keeper.address, now),
    ...priced.map(({ closes_at }) => closes_at + FIRST_PRICE_WAIT),
  ];
  const next = Math.min(...moments.filter((moment) => moment > now));
  /** A price that is awaited arrives in one of the next ledgers. */
  return { kind: "idle", milliseconds: next * 1000 - Date.now(), endsWithLedger: closed.length > 0 };
}

/** The work of an account without a role: results, then payments. */
export async function nextHelperJob(helper: Wallet, isResting: IsResting): Promise<Next> {
  const markets = await readUnfinished();
  const now = Math.floor(Date.now() / 1000);
  const priced = markets.filter(({ source }) => source.kind === "price");
  const left = markets.filter(({ closes_at }) => now >= closes_at + HELPER_WAIT);
  return (
    (await nextResult(helper, closedFor(HELPER_WAIT, priced, now), now, isResting)) ??
    nextPayment(helper, left, isResting) ?? {
      kind: "idle",
      milliseconds: LONGEST_IDLE * 1000,
      endsWithLedger: false,
    }
  );
}

/** The markets that closed this long ago and have no result. The one that closed first goes first, because
    its prices can be read for less than a day. */
function closedFor(seconds: number, markets: readonly Market[], now: number): Market[] {
  return markets
    .filter((market) => stageOf(market, now) === "waiting" && now >= market.closes_at + seconds)
    .toSorted((a, b) => a.closes_at - b.closes_at);
}

async function nextResult(
  wallet: Wallet,
  closed: readonly Market[],
  now: number,
  isResting: IsResting,
): Promise<Next | null> {
  const markets = closed.filter(({ id }) => !isResting(`result ${id}`));
  for (let i = 0; i < markets.length; i += SETTLED_TOGETHER) {
    const ids = markets.slice(i, i + SETTLED_TOGETHER).map(({ id }) => id);
    const ready = await readSettleable(chain, ids);
    if (ready.length === 0) continue;
    return {
      kind: "job",
      items: ready.map((id) => `result ${id}`),
      run: () => perform(wallet, `settled markets ${ready.join(", ")}`, settleMany(chain.contractId, ready)),
    };
  }
  const late = markets.find(
    ({ id, closes_at }) => now >= closes_at + (withoutPrice.has(id) ? MISSING_PRICE_WAIT : LATE_PRICE_WAIT),
  );
  if (!late) return null;
  return { kind: "job", items: [`result ${late.id}`], run: () => decideLate(wallet, late, now) };
}

async function decideLate(wallet: Wallet, market: Market, now: number): Promise<void> {
  const settled = await perform(wallet, `settled market ${market.id}`, settle(chain.contractId, market.id));
  if (settled.ok || settled.error.kind !== "refused") return;
  const { reason } = settled.error;
  const isMissing = reason === "PriceMissing" && now >= market.closes_at + MISSING_PRICE_WAIT;
  if (reason === "PriceMissing") withoutPrice.add(market.id);
  if (reason !== "PriceFrozen" && !isMissing) return;
  const cause = isMissing ? "a price is missing" : "the price stood still";
  const text = `refunded market ${market.id} because ${cause}`;
  await perform(wallet, text, refund(chain.contractId, market.id));
}

async function nextOpenings(
  keeper: Wallet,
  markets: readonly Market[],
  now: number,
  isResting: IsResting,
): Promise<Next | null> {
  for (const [name, closesAt] of opened) if (closesAt <= now) opened.delete(name);
  const due = dueKinds(markets, keeper.address, now)
    .filter((each) => !opened.has(nameOf(each)))
    .filter((each) => !isResting(nameOf(each)));
  const rates = await readRates(due);
  /** The contract refuses to open a market when the feed has fallen behind. */
  const ready = due.filter(({ kind }) => now - (rates.get(kind.asset)?.time ?? 0) <= OLDEST_PRICE);
  const group = ready.slice(0, OPENED_TOGETHER);
  if (group.length === 0) return null;
  const terms = group.map((each) => priceMarketTerms(each, rates.get(each.kind.asset)?.rate ?? 0));
  const backing = terms.reduce((sum, each) => sum + each.backing, 0n);
  return {
    kind: "job",
    items: group.map(nameOf),
    run: async () => {
      if (!(await hasMoney(keeper, backing))) return;
      const text = `opened markets on ${terms.map(({ asset }) => asset).join(", ")}`;
      const sent = await perform(keeper, text, createPriceMarkets(chain.contractId, keeper.address, terms));
      if (sent.ok) for (const each of group) opened.set(nameOf(each), each.closesAt);
    },
  };
}

function nameOf({ kind, closesAt }: DueKind): string {
  return `opening ${kind.asset} ${kind.timeframe} ${closesAt}`;
}

/** Several kinds of market follow the same price, which is read once. */
async function readRates(due: readonly DueKind[]) {
  const kinds = new Map(due.map(({ kind }) => [kind.asset, kind]));
  const rates = await Promise.all(
    [...kinds.values()].map(async (kind) => [kind.asset, await readLatestRate(chain, kind)] as const),
  );
  return new Map(rates);
}
