import { readLatestRate } from "@fair-guess/kit/feed";
import { type Market, stageOf } from "@fair-guess/kit/market";
import { createPriceMarkets, refundMany, settleMany } from "@fair-guess/kit/operation";
import { readRefundable, readSettleable } from "@fair-guess/kit/read";
import { isRound } from "@fair-guess/kit/timeframe";
import { errorText } from "@fair-guess/service-kit/error-text";
import type { Wallet } from "@fair-guess/service-kit/wallet";

import { chain, collectMoney, perform } from "./accounts.ts";
import type { IsResting, Next } from "./lane.ts";
import { nextPayment } from "./payments.ts";
import { countLosses, hasLostTooMuch } from "./pool-losses.ts";
import { type DueKind, dueKinds, nextOpening, priceMarketTerms } from "./price-schedule.ts";
import { log, warn } from "./report.ts";
import { readUnfinished } from "./unfinished.ts";

/** Times are in seconds. Reflector publishes the last price of a market 24 to 45 seconds after its close. */
const FIRST_PRICE_WAIT = 20;
/** From then on, the contract is asked whether a market without a result can be refunded. */
const LATE_PRICE_WAIT = 2 * 60;
/** The contract allows a little more. */
const OLDEST_PRICE = 14 * 60;
const LONGEST_IDLE = 30;
/** A running keeper settles and pays sooner, so a helper does not send the same transactions beside it. */
const HELPER_WAIT = 5 * 60;

/** One transaction settles or refunds this many markets well within the limits of the network. */
const ENDED_TOGETHER = 10;
/** The events of one transaction may take 16 KB, and a new market takes a little over 1 KB of it. */
const OPENED_TOGETHER = 8;

/** When each market that was opened here closes, by its name. The RPC server can answer for a while without
    knowing a new market, and must not lead to a second one. */
const opened = new Map<string, number>();

/** The work of the keeper's account: results first, then new markets, then payments. Within these, its own
    markets and those on events come before the markets of strangers, who could open any number of them. */
export async function nextKeeperJob(keeper: Wallet, isResting: IsResting): Promise<Next> {
  const markets = await readUnfinished();
  const now = Math.floor(Date.now() / 1000);
  const priced = markets.filter(({ source }) => source.kind === "price");
  countLosses(
    priced.filter((market) => market.creator === keeper.address && isRound(market)),
    now,
  );
  const closed = closedFor(FIRST_PRICE_WAIT, priced, now);
  const late = closedFor(LATE_PRICE_WAIT, priced, now);
  const isOwn = ({ creator, source }: Market) => creator === keeper.address || source.kind === "event";
  const isOther = (market: Market) => !isOwn(market);
  /** Prices can be read for less than a day, so every result comes before any payment. A refund stays
      possible for good, so those of strangers come last. */
  const job =
    (await nextResult(keeper, closed.filter(isOwn), isResting)) ??
    (await nextRefund(keeper, late.filter(isOwn), isResting)) ??
    (await nextOpenings(keeper, priced, now, isResting)) ??
    (await nextResult(keeper, closed.filter(isOther), isResting)) ??
    nextPayment(keeper, markets.filter(isOwn), isResting) ??
    nextPayment(keeper, markets.filter(isOther), isResting) ??
    (await nextRefund(keeper, late.filter(isOther), isResting));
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

/** The work of an account without a role: results, then payments, then refunds. */
export async function nextHelperJob(helper: Wallet, isResting: IsResting): Promise<Next> {
  const markets = await readUnfinished();
  const now = Math.floor(Date.now() / 1000);
  const priced = markets.filter(({ source }) => source.kind === "price");
  const closed = closedFor(HELPER_WAIT, priced, now);
  const left = markets.filter(({ closes_at }) => now >= closes_at + HELPER_WAIT);
  return (
    (await nextResult(helper, closed, isResting)) ??
    nextPayment(helper, left, isResting) ??
    (await nextRefund(helper, closed, isResting)) ?? {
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
  isResting: IsResting,
): Promise<Next | null> {
  const ready = await firstReady(closed, readSettleable, isResting);
  if (!ready) return null;
  const text = `settled markets ${ready.join(", ")}`;
  const run = () => perform(wallet, text, settleMany(chain.contractId, ready));
  return { kind: "job", items: ready.map(resultOf), run };
}

/** The contract checks the reason: the price stood still, is missing for good, or the feed fails for days. */
async function nextRefund(
  wallet: Wallet,
  late: readonly Market[],
  isResting: IsResting,
): Promise<Next | null> {
  const ready = await firstReady(late, readRefundable, isResting);
  if (!ready) return null;
  const text = `refunded markets ${ready.join(", ")} because they have no fair price`;
  const run = () => perform(wallet, text, refundMany(chain.contractId, ready));
  return { kind: "job", items: ready.map(resultOf), run };
}

const resultOf = (id: number) => `result ${id}`;

/** The first of these markets that can be ended together, or `null` when none can. */
async function firstReady(
  markets: readonly Market[],
  readReady: typeof readSettleable,
  isResting: IsResting,
): Promise<number[] | null> {
  const ids = markets.map(({ id }) => id).filter((id) => !isResting(resultOf(id)));
  for (let i = 0; i < ids.length; i += ENDED_TOGETHER) {
    const ready = await readReady(chain, ids.slice(i, i + ENDED_TOGETHER));
    if (ready.length > 0) return ready;
  }
  return null;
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
  const isBraking = hasLostTooMuch();
  if (isBraking) void warn("the rounds lost too much in a day, so new ones open with the smallest pool");
  const openings = group.map((due) => {
    const rate = rates.get(due.kind.asset)?.rate ?? 0;
    return { due, terms: priceMarketTerms(due, rate, isBraking) };
  });
  return { kind: "job", items: group.map(nameOf), run: () => open(keeper, openings) };
}

type PlannedOpening = { due: DueKind; terms: ReturnType<typeof priceMarketTerms> };

/** Opens the markets with the smallest pools first when the money is not enough for all of them. */
async function open(keeper: Wallet, openings: readonly PlannedOpening[]): Promise<void> {
  const wanted = openings.reduce((sum, { terms }) => sum + terms.backing, 0n);
  let left = await collectMoney(keeper, wanted);
  const paid: PlannedOpening[] = [];
  for (const each of openings.toSorted((a, b) => Number(a.terms.backing - b.terms.backing))) {
    if (each.terms.backing > left) break;
    left -= each.terms.backing;
    paid.push(each);
  }
  if (paid.length === 0) return;
  const terms = paid.map((each) => each.terms);
  const text = `opened markets on ${terms.map(({ asset }) => asset).join(", ")}`;
  const sent = await perform(keeper, text, createPriceMarkets(chain.contractId, keeper.address, terms));
  if (sent.ok) for (const { due } of paid) opened.set(nameOf(due), due.closesAt);
}

function nameOf({ kind, closesAt }: DueKind): string {
  return `opening ${kind.asset} ${kind.timeframe} ${closesAt}`;
}

/** Several kinds of market follow the same price, which is read once. A price that cannot be read holds up
    only its own markets. */
async function readRates(due: readonly DueKind[]) {
  const kinds = new Map(due.map(({ kind }) => [kind.asset, kind]));
  const rates = await Promise.all(
    [...kinds.values()].map(async (kind) => {
      const latest = await readLatestRate(chain, kind).catch((error: unknown) => {
        log(`the price of ${kind.asset} could not be read: ${errorText(error)}`);
        return null;
      });
      return [kind.asset, latest] as const;
    }),
  );
  return new Map(rates);
}
