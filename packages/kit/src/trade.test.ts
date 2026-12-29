import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { planBill } from "./bill.ts";
import type { Order } from "./market.ts";
import { chanceOf, isPriceable, poolAt } from "./pool.ts";
import { openingAround } from "./ranges.ts";
import { buy, estimateTrade, gainAt, mostToSpend, sell, type Situation } from "./trade.ts";

const START = 1_798_000_200;
/** The contract's tests check the same file, so both sides must agree on what a trade costs. */
const TRADES = new URL("../../../contracts/market/shared/trades.csv", import.meta.url);

function isClose(actual: number, expected: number, tolerance = 0.000_001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
}

function opened(weights: readonly number[], backing: number): Situation {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const chances = weights.map((weight) => weight / total);
  const depth = backing / Math.log(1 / Math.min(...chances));
  return { pool: { chances, depth }, shares: weights.map(() => 0), spent: 0 };
}

/** The one-month peso market in the examples of the README, just opened at 20 pesos per dollar. */
const PESO_RANGES = openingAround(20, 0.7);
const PESO = opened(PESO_RANGES.weights, 5_000);
const PESO_EDGES = { first_edge: PESO_RANGES.firstEdge, step: PESO_RANGES.step };
const EVERY_RANGE_BUT_ONE = PESO.shares.map((_, i) => i).filter((i) => i !== 8);

test("trades cost the same as in the contract", () => {
  let [name, opening, situation]: [string, Situation, Situation] = ["", PESO, PESO];
  for (const line of readFileSync(TRADES, "utf8").trim().split("\n").slice(1)) {
    const [market = "", backing, weights = "", duration, after, orders = "", fee, cost, payment] =
      line.split(",");
    if (market !== name) {
      name = market;
      opening = opened(weights.split(" ").map(Number), Number(backing) / 1e7);
      situation = opening;
    }
    const terms = {
      chances: situation.pool.chances,
      opening_depth: opening.pool.depth,
      opened_at: START,
      trading_ends_at: START + (Number(duration) * 3) / 4,
    };
    const estimate = estimateTrade(
      { ...situation, pool: poolAt(terms, START + Number(after)) },
      orders.split(" ").map((order): Order => {
        const [first = 0, last = 0, shares = 0] = order.split(":").map(Number);
        return { first, last, shares: shares / 1e7 };
      }),
    );
    isClose(estimate.fee, Number(fee) / 1e7);
    isClose(estimate.cost, Number(cost) / 1e7);
    isClose(estimate.payment, Number(payment) / 1e7);
    situation = {
      pool: { chances: estimate.chances, depth: opening.pool.depth },
      shares: estimate.shares,
      spent: estimate.spent,
    };
  }
});

test("a purchase spends exactly the dollars asked for", () => {
  for (const ranges of [[4], [5, 6, 7], [2, 9], EVERY_RANGE_BUT_ONE]) {
    const trade = buy(PESO, ranges, 50);
    isClose(trade.cost, 50);
    isClose(trade.payment, 50);
    assert.ok(chanceOf(trade.chances, ranges) > chanceOf(PESO.pool.chances, ranges));
  }
});

test("the most to spend is what the contract still accepts", () => {
  const most = mostToSpend(PESO, [4]);
  assert.ok(isPriceable(buy(PESO, [4], most * 0.99).chances));
  assert.ok(!isPriceable(buy(PESO, [4], most * 1.05).chances));
});

test("a profit from a sale stays in the market until the result", () => {
  const bought = buy(PESO, [4], 50);
  const pool = {
    ...PESO.pool,
    chances: buy({ ...PESO, pool: { ...PESO.pool, chances: bought.chances } }, [4], 300).chances,
  };
  const held = { pool, shares: bought.shares, spent: bought.spent };
  const sold = sell(held, [4], bought.shares[4] ?? 0);
  assert.ok(sold.cost < -50);
  isClose(sold.payment, -50);
  isClose(gainAt(sold, 0), -sold.spent);
});

test("round ranges cover the likely rates", () => {
  assert.equal(PESO_RANGES.step, 0.25);
  for (const [rate, spread] of [
    [0.2071, 0.0014],
    [5.52, 0.25],
    [87_412, 5_900],
    [20, 0.7],
  ] as const) {
    const { firstEdge, step, weights } = openingAround(rate, spread);
    const lastEdge = firstEdge + step * (weights.length - 2);
    assert.ok(firstEdge < rate - 2.5 * spread && lastEdge >= rate + 3 * spread - step / 1e6);
    assert.ok(weights.length >= 9 && weights.length <= 24, `${weights.length} ranges`);
    assert.ok(Math.min(...weights) > 0);
  }
});

test("the peso bill in the README is planned as described", () => {
  const plan = planBill(PESO, PESO_EDGES, 400_000, 500);
  assert.ok(plan);
  isClose(plan.trade.cost, 500, 0.01);
  isClose(plan.mostCost, 20_619, 0.5);
  assert.equal(plan.lowestRate, 17.75);
  PESO.shares.forEach((_, i) => {
    const low = i === 0 ? plan.lowestRate : PESO_EDGES.first_edge + (i - 1) * PESO_EDGES.step;
    assert.ok(400_000 / low - gainAt(plan.trade, i) <= plan.mostCost + 0.01);
  });
});

test("the peso prices in the README are right", () => {
  const between19And20 = [5, 6, 7, 8];
  isClose(chanceOf(PESO.pool.chances, between19And20), 0.413, 0.001);
  isClose(buy(PESO, between19And20, 50).shares[5] ?? 0, 115.4, 0.05);
});
