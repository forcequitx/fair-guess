import { type Market, stageOf } from "@fair-guess/kit/market";
import { createEventMarket, type EventMarketTerms, refund, settleEvent } from "@fair-guess/kit/operation";

import { chain, collectMoney, perform } from "./accounts.ts";
import type { EventResults } from "./event-results.ts";
import { dueEvents } from "./event-schedule.ts";
import type { IsResting, Next } from "./lane.ts";
import { resolver } from "./own-accounts.ts";
import { warn } from "./report.ts";
import { readUnfinished } from "./unfinished.ts";

/** Times are in seconds. */
const DAY = 24 * 60 * 60;
/** Polymarket sometimes corrects itself, so an unclear result gets this long from when it was first seen. */
const UNCLEAR_RESULT_WAIT = DAY;
/** From then on anyone can refund an event market, so waiting longer has no use. */
const MISSING_RESULT_WAIT = 21 * DAY;
const LONGEST_IDLE = 60;

/** Markets that Polymarket's questions ask for and that are not open yet. */
let toOpen: EventMarketTerms[] = [];

/** Looks for new questions on Polymarket, unless the last ones still wait to be opened. Gives `false` when
    some could not be looked for, so that the next search comes sooner. */
export async function findQuestions(): Promise<boolean> {
  if (toOpen.length > 0) return false;
  const now = Math.floor(Date.now() / 1000);
  let hasReadAll = true;
  const due = await dueEvents(await readUnfinished(), now, (problem) => {
    hasReadAll = false;
    void warn(problem);
  });
  toOpen = due;
  return hasReadAll;
}

/** The work of the resolver's account: results first, then new markets. */
export async function nextResolverJob(results: EventResults, isResting: IsResting): Promise<Next> {
  const markets = (await readUnfinished()).filter(({ source }) => source.kind === "event");
  const now = Math.floor(Date.now() / 1000);
  const own = markets.filter(({ creator }) => creator === resolver.address);
  const closed = own.filter((market) => stageOf(market, now) === "waiting");
  results.follow(closed);
  for (const market of closed) {
    const item = `result ${market.id}`;
    const run = isResting(item) ? null : decide(market, results, now);
    if (run) return { kind: "job", items: [item], run };
  }

  const taken = new Set(markets.map(({ source }) => (source.kind === "event" ? source.page : "")));
  toOpen = toOpen.filter(({ question }) => !taken.has(question.page));
  const terms = toOpen.find((each) => !isResting(nameOf(each)));
  if (terms) {
    toOpen = toOpen.filter((each) => each !== terms);
    return { kind: "job", items: [nameOf(terms)], run: () => open(terms) };
  }

  const closings = own.map(({ closes_at }) => closes_at).filter((moment) => moment > now);
  const next = Math.min(now + LONGEST_IDLE, ...closings);
  return { kind: "idle", milliseconds: next * 1000 - Date.now(), endsWithLedger: false };
}

const nameOf = ({ question }: EventMarketTerms) => `opening ${question.page}`;

async function open(terms: EventMarketTerms): Promise<void> {
  if ((await collectMoney(resolver, terms.backing)) < terms.backing) return;
  const text = `opened a market on ${terms.question.page}`;
  const sent = await perform(resolver, text, createEventMarket(chain.contractId, terms));
  /** Goes back on the list after a problem of the network. If the market did open after all, its question
      is taken, and the list drops it. */
  if (!sent.ok && sent.error.kind !== "refused") toOpen.push(terms);
}

/** What to do with a closed market now, or `null` when only waiting helps. */
function decide(market: Market, results: EventResults, now: number): (() => Promise<unknown>) | null {
  const result = results.resultOf(market.id);
  if (!result || market.source.kind !== "event") return null;
  /** A clear result counts however late it is, for example after the keeper was off for a month. */
  if (result.kind !== "won" && now >= market.closes_at + MISSING_RESULT_WAIT) {
    return () => refundMarket(market, "no result came in three weeks");
  }
  switch (result.kind) {
    case "waiting":
      return null;
    case "won": {
      const text = `settled market ${market.id} at ${market.source.labels[result.range]}`;
      return () => perform(resolver, text, settleEvent(chain.contractId, market.id, result.range));
    }
    case "unclear":
      if (now >= result.since + UNCLEAR_RESULT_WAIT) {
        return () => refundMarket(market, "Polymarket's result is not one range");
      }
      void warn(`Polymarket's result for market ${market.id} is not one range yet`);
      return null;
    case "changed":
      void warn(`Polymarket's ranges for market ${market.id} are not the saved ones`);
      return null;
    case "missing":
      void warn(`Polymarket did not give the question of market ${market.id}`);
      return null;
  }
}

/** The contract checks the reason again and refuses a refund that is not due. */
async function refundMarket(market: Market, reason: string): Promise<void> {
  const text = `refunded market ${market.id} because ${reason}`;
  await perform(resolver, text, refund(chain.contractId, market.id));
}
