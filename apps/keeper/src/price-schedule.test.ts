import assert from "node:assert/strict";
import { test } from "node:test";

import type { Market } from "@fair-guess/kit/market";
import { nextOpenings } from "@fair-guess/kit/opening";
import { timeframeOf } from "@fair-guess/kit/timeframe";
import { toNumber } from "@fair-guess/kit/units";

import { dueKinds, priceMarketTerms, roundClose } from "./price-schedule.ts";

const MINUTE = 60;
const KEEPER = "keeper";
const at = (time: string) => Date.parse(time) / 1000;
const written = (time: number | null) => (time === null ? null : new Date(time * 1000).toISOString());
const kindName = (market: Market) =>
  `${market.source.kind === "price" ? market.source.asset : ""} ${timeframeOf(market)}`;

test("a round opens a minute before its trading time and not much later", () => {
  const close = (time: string, minutes: number) =>
    written(roundClose(at(time), minutes * MINUTE, 5 * MINUTE))?.slice(11, 16);
  assert.equal(close("2026-12-26T12:04:00Z", 5), "12:15");
  assert.equal(close("2026-12-26T12:06:00Z", 5), "12:15");
  assert.equal(close("2026-12-26T12:07:00Z", 5), undefined);
  assert.equal(close("2026-12-26T12:04:00Z", 10), "12:20");
  assert.equal(close("2026-12-26T12:09:00Z", 15), "12:30");
});

/** Plays two days of the schedule, as if every market opened a few seconds after it was due. */
test("each kind always has a market to trade, and each market has the timeframe of its kind", () => {
  const start = at("2026-12-26T12:00:00Z");
  const opened: Market[] = [];
  const gaps = new Map<string, number>();
  for (let now = start; now < start + 2 * 24 * 60 * MINUTE; now += 15) {
    const dueNow = dueKinds(opened, KEEPER, now);
    const announced = dueNow.length === 0 ? [] : nextOpenings(opened, KEEPER);
    for (const due of dueNow) {
      const name = `${due.kind.asset} ${due.kind.timeframe}`;
      const opensAt = announced.find(({ last }) => kindName(last) === name)?.opensAt;
      /** The site names the minute in which the next market opens. */
      if (opensAt !== undefined) assert.ok(Math.abs(now - opensAt) < MINUTE, `${name} at ${written(now)}`);
      const terms = priceMarketTerms(due, 1, false);
      const [opened_at, closes_at] = [now + 8, terms.closesAt];
      const duration = closes_at - opened_at;
      const deciding = duration < 30 * MINUTE ? 5 * MINUTE : duration < 24 * 60 * MINUTE ? 15 * MINUTE : 0;
      assert.ok(duration >= 8 * MINUTE);
      assert.equal(timeframeOf({ opened_at, closes_at }), due.kind.timeframe);
      opened.push({
        id: opened.length + 1,
        creator: KEEPER,
        source: { kind: "price", ...terms, opening_rate: 1, first_edge: terms.firstEdge },
        opened_at,
        closes_at,
        trading_ends_at: closes_at - Math.max(Math.floor(duration / 4), deciding),
      } as unknown as Market);
    }
    for (const market of opened) {
      if (now >= market.opened_at && now < market.trading_ends_at) gaps.set(kindName(market), now);
    }
    /** The first rounds after a start can be missed. */
    if (now < start + 60 * MINUTE) continue;
    for (const [kind, last] of gaps) assert.equal(last, now, `${kind} has no market at ${written(now)}`);
  }
  assert.equal(gaps.size, 5 * 6 + 7);
});

test("a market has between 7 and 30 ranges at any price", () => {
  for (const due of dueKinds([], KEEPER, at("2026-12-26T12:04:00Z"))) {
    for (const rate of [0.1154, 0.8033, 1.0704, 5.67, 19.99, 59.9, 1_571, 49_240, 123_456]) {
      const { weights, backing } = priceMarketTerms(due, rate, false);
      assert.ok(
        weights.length >= 7 && weights.length <= 30,
        `${due.kind.asset} at ${rate}: ${weights.length}`,
      );
      assert.ok(toNumber(backing) >= 500);
    }
  }
});
