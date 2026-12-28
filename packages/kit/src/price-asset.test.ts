import assert from "node:assert/strict";
import { test } from "node:test";

import { workdayClose } from "./price-asset.ts";

test("currency markets close on a workday", () => {
  const close = (day: string) => new Date(workdayClose(Date.parse(day) / 1000, 17.5) * 1000).toISOString();
  assert.equal(close("2027-01-25T03:00:00Z"), "2027-01-25T17:30:00.000Z");
  assert.equal(close("2027-01-24T03:00:00Z"), "2027-01-22T17:30:00.000Z");
  assert.equal(close("2027-01-01T03:00:00Z"), "2026-12-31T17:30:00.000Z");
  assert.equal(close("2027-12-26T03:00:00Z"), "2027-12-24T17:30:00.000Z");
});
