import assert from "node:assert/strict";
import { test } from "node:test";

import type { Market } from "./market.ts";
import { isNew, nextOpenings } from "./opening.ts";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const KEEPER = "keeper";
/** A whole hour. */
const START = 1_798_002_000;

/** `lasts` and `trades` are the seconds from the opening to the close and to the end of trading. */
function market(id: number, asset: string | null, lasts: number, trades: number, creator = KEEPER): Market {
  return {
    id,
    creator,
    status: "open",
    source: asset === null ? { kind: "event" } : { kind: "price", asset },
    opened_at: START,
    trading_ends_at: START + trades,
    closes_at: START + lasts,
  } as unknown as Market;
}

test("a market is new for a quarter of its trading time, and for a day at most", () => {
  const twoDays = market(1, null, 2 * DAY, 36 * HOUR);
  assert.equal(isNew(twoDays, START), true);
  assert.equal(isNew(twoDays, START + 9 * HOUR - 1), true);
  assert.equal(isNew(twoDays, START + 9 * HOUR), false);
  const month = market(2, "MXN", 30 * DAY, 22 * DAY);
  assert.equal(isNew(month, START + DAY - 1), true);
  assert.equal(isNew(month, START + DAY), false);
});

test("a round, a finished market and a page without a clock have no new market", () => {
  assert.equal(isNew(market(1, "BTC", 11 * MINUTE, 6 * MINUTE), START), false);
  assert.equal(isNew(market(2, "BTC", 81 * MINUTE, 60 * MINUTE), START), false);
  const day = market(3, "BTC", 40 * HOUR, 30 * HOUR);
  assert.equal(isNew(day, START), true);
  assert.equal(isNew({ ...day, status: "refunded" }, START), false);
  assert.equal(isNew(day, 0), false);
});

test("the next market opens in the last whole minute before trading stops", () => {
  const markets = [
    market(1, "BTC", 11 * MINUTE, 6 * MINUTE),
    market(2, "BTC", 21 * MINUTE, 16 * MINUTE - 15),
    market(3, "ETH", 11 * MINUTE, 6 * MINUTE),
    market(4, "XLM", 11 * MINUTE, 6 * MINUTE, "a stranger"),
    market(5, null, 2 * DAY, 36 * HOUR),
  ];
  assert.deepEqual(
    nextOpenings(markets, KEEPER).map(({ last, opensAt }) => [last.id, (opensAt - START) / MINUTE]),
    [
      [1, 5],
      [3, 5],
      [2, 15],
    ],
  );
});

test("only the latest market of a price and a length has a next one", () => {
  const first = market(1, "BTC", 11 * MINUTE, 6 * MINUTE);
  const second = {
    ...first,
    id: 2,
    opened_at: START + 5 * MINUTE,
    trading_ends_at: START + 11 * MINUTE,
    closes_at: START + 16 * MINUTE,
  };
  assert.deepEqual(
    nextOpenings([second, first], KEEPER).map(({ last }) => last.id),
    [2],
  );
});
