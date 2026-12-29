import assert from "node:assert/strict";
import { test } from "node:test";

import { endsOf, joinLabels } from "./event-label.ts";

test("the ends of a range are read as they are written", () => {
  const ends = (label: string) => {
    const found = endsOf(label);
    return found && [found.low, found.high];
  };
  assert.deepEqual(ends("<$4.50"), [null, "$4.50"]);
  assert.deepEqual(ends("≤-0.5%"), [null, "-0.5%"]);
  assert.deepEqual(ends("19°C or below"), [null, "19°C"]);
  assert.deepEqual(ends("56°F or higher"), ["56°F", null]);
  assert.deepEqual(ends("1.5B+"), ["1.5B", null]);
  assert.deepEqual(ends("20°C"), ["20°C", "20°C"]);
  assert.deepEqual(ends("38°F to 39°F"), ["38°F", "39°F"]);
  assert.deepEqual(ends("-300 to -200"), ["-300", "-200"]);
  assert.deepEqual(ends("225-250M"), ["225M", "250M"]);
  assert.deepEqual(ends("-0.9 – -0.5%"), ["-0.9%", "-0.5%"]);
  assert.deepEqual(ends("$750B-$1.00T"), ["$750B", "$1.00T"]);
  assert.equal(ends("Other"), null);
});

test("neighbouring ranges get one name", () => {
  assert.equal(joinLabels("300-319", "380-399"), "300-399");
  assert.equal(joinLabels("20°C", "20°C"), "20°C");
  assert.equal(joinLabels("20°C", "23°C"), "20°C to 23°C");
  assert.equal(joinLabels("19°C or below", "22°C"), "Up to 22°C");
  assert.equal(joinLabels("22°C", "25°C or higher"), "22°C+");
  assert.equal(joinLabels("-0.4%", "0.1%"), "-0.4% to 0.1%");
  assert.equal(joinLabels("<20", "580+"), "Any result");
});
