import assert from "node:assert/strict";
import { test } from "node:test";

import { outcomeOf } from "./polymarket.ts";
import { isOpenEnough, readRanges } from "./question.ts";

const answers = (labels: string[], chances: number[] = []) =>
  labels.map((label, i) => ({ label, chance: chances[i] ?? 0 }));
const sorted = (labels: string[]) => readRanges(answers(labels))?.map(({ label }) => label);

test("ranges are put in rising order", () => {
  assert.deepEqual(sorted(["60+", "<20", "20-39", "40-59"]), ["<20", "20-39", "40-59", "60+"]);
  assert.deepEqual(sorted(["1.2B+", "<1B", "1.1-1.2B", "1-1.1B"]), ["<1B", "1-1.1B", "1.1-1.2B", "1.2B+"]);
  assert.deepEqual(sorted(["<36,000", "36,000-38,000", "38,000+"]), ["<36,000", "36,000-38,000", "38,000+"]);
});

test("every way in which Polymarket names ranges without gaps is read", () => {
  const complete = [
    ["-2°C or below", "-1°C", "0°C", "1°C", "2°C or higher"],
    ["37°F or below", "38°F to 39°F", "40°F to 41°F", "42°F or higher"],
    ["≤-0.5%", "-0.4%", "-0.3%", "≥-0.2%"],
    ["<1.0%", "1.0–1.4%", "1.5–1.9%", "2.0%+"],
    ["<$4.00T", "$4.00-$4.50T", "$4.50-$5.00T", "$5.00T+"],
    ["<7.4M", "7.4M to 7.5M", "7.5M to 7.6M", "7.6M+"],
    ["<0", "0 to 25k", "25k to 50k", "50k+"],
    ["<$750B", "$750B-$1.00T", "$1.00T-$1.25T", "$1.25T+"],
    ["7 or fewer", "8", "9", "10 or more"],
  ];
  for (const labels of complete) assert.deepEqual(sorted(labels.toReversed()), labels);
});

test("ranges with gaps or other words are refused", () => {
  assert.equal(sorted(["580+", "<20", "20-39", "40-59"]), undefined);
  assert.equal(sorted(["<20", "25-39", "40+"]), undefined);
  assert.equal(sorted(["<20", "20-39", "Other"]), undefined);
  assert.equal(sorted(["20-39", "40-59", "60+"]), undefined);
  assert.equal(sorted(["≤3.2%", "3.4%", "3.5%", "≥3.6%"]), undefined);
  assert.equal(sorted(["<-1.0%", "-0.9 – -0.5%", "-0.4 – 0.0%", "0.1%+"]), undefined);
  assert.equal(sorted(["<20", "20-39", "20-39", "40+"]), undefined);
});

test("a question that is almost decided, or that nobody traded yet, is left out", () => {
  const question = (chances: number[]) => ({
    page: "",
    title: "",
    startsAt: null,
    endsAt: 0,
    ranges: answers(["<20", "20-39", "40+"], chances),
  });
  assert.equal(isOpenEnough(question([0.5, 0.1, 0.4])), true);
  assert.equal(isOpenEnough(question([0.9, 0.1, 0])), false);
  assert.equal(isOpenEnough(question([0, 0, 0])), false);
  assert.equal(isOpenEnough(question([0.5, 0.5, 0.5])), false);
});

test("only one clear winner counts as a result", () => {
  const event = (closed: boolean, prices: string[], outcomes = ["Yes", "No"]) => ({
    closed,
    markets: prices.map((price, i) => ({
      groupItemTitle: `range ${i}`,
      closed,
      outcomes,
      outcomePrices: [price, "0"],
    })),
  });
  const saved = ["range 2", "range 0", "range 1"];
  assert.deepEqual(outcomeOf(event(true, ["0", "1", "0"]), saved), { kind: "won", range: 2 });
  assert.deepEqual(outcomeOf(event(false, ["0", "1", "0"]), saved), { kind: "waiting" });
  assert.deepEqual(outcomeOf(event(true, ["0.5", "0.5", "0"]), saved), { kind: "unclear" });
  assert.deepEqual(outcomeOf(event(true, ["1", "1", "0"]), saved), { kind: "unclear" });
  assert.deepEqual(outcomeOf(event(true, ["0", "0", "0"]), saved), { kind: "unclear" });
  assert.deepEqual(outcomeOf(event(true, ["0", "1", "0", "0"]), saved), { kind: "changed" });
  assert.deepEqual(outcomeOf(event(true, ["0", "1"]), saved), { kind: "changed" });
  assert.deepEqual(outcomeOf(event(true, ["0", "1", "0"], ["No", "Yes"]), saved), { kind: "unclear" });
  assert.deepEqual(outcomeOf(event(true, ["0", "1", "0"], ["Over", "Under"]), saved), { kind: "unclear" });
});
