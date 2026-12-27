import { endsOf } from "@fair-guess/kit/event-label";

/** One answer Polymarket can give, and the chance its traders give it. */
export type QuestionRange = { label: string; chance: number };

export type Question = {
  page: string;
  title: string;
  /** When counting begins, for questions that count something. */
  startsAt: number | null;
  endsAt: number;
  /** In rising order. */
  ranges: QuestionRange[];
};

/** A number as it stands in a label. `precision` is the value of its last digit. */
type Amount = { value: number; precision: number };

const MULTIPLIERS: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
const PLAIN_UNITS = ["", "%", "°C", "°F"];
const AMOUNT = /^([-−]?)\$?([\d,]*)(?:\.(\d+))?\s?(\D*)$/;

/** The contract keeps at most this many ranges for one market, and names of at most this many bytes. */
const MOST_RANGES = 64;
const LONGEST_LABEL = 40;
const MOST_IN_ONE_RANGE = 0.6;
/** The odds of all ranges add up to about 1 once people trade them. A new question starts far from it. */
const LEAST_TOTAL = 0.85;
const MOST_TOTAL = 1.25;

/** Reads labels such as "<20", "20-39", "20°C", "1.1-1.2B" and "580+", and sorts them. Gives `null`
    unless they cover every number once, from an open end below to an open end above. */
export function readRanges(answers: readonly QuestionRange[]): QuestionRange[] | null {
  const all = answers.flatMap((answer) => {
    const ends = endsOf(answer.label);
    if (!ends) return [];
    const [low, high] = [readAmount(ends.low), readAmount(ends.high)];
    return [{ answer, isIncluded: ends.isIncluded, low, high }];
  });
  const sorted = all.toSorted((a, b) => (a.low?.value ?? -Infinity) - (b.low?.value ?? -Infinity));
  const [first, last] = [sorted[0], sorted.at(-1)];
  const closed = sorted.slice(1, -1).flatMap(({ low, high }) => (low && high ? [{ low, high }] : []));
  const [lowest, highest] = [closed[0], closed.at(-1)];
  if (!first || !last || !lowest || !highest || closed.length !== answers.length - 2) return null;
  if (first.low || !first.high || !last.low || last.high) return null;

  /** Between counts, such as 39 and 40, or 3.3% and 3.4%, the gap is one step of the last digit.
      Between amounts that share an edge it is 0. */
  const precision = Math.min(...closed.flatMap(({ low, high }) => [low.precision, high.precision]));
  const gap = (closed[1]?.low ?? last.low).value - lowest.high.value;
  const isSame = (a: number, b: number) => Math.abs(a - b) < precision / 100;
  const isGapless =
    (isSame(gap, 0) || isSame(gap, precision)) &&
    isSame(lowest.low.value - first.high.value, first.isIncluded ? gap : 0) &&
    isSame(last.low.value - highest.high.value, last.isIncluded ? gap : 0) &&
    closed.every(({ low, high }, i) => {
      const next = closed[i + 1]?.low;
      return high.value >= low.value && (!next || isSame(next.value - high.value, gap));
    });
  return isGapless ? sorted.map(({ answer }) => ({ label: answer.label, chance: answer.chance })) : null;
}

/** A question is worth asking while its answer is still open, and once its odds mean something. */
export function isOpenEnough({ ranges }: Question): boolean {
  const total = totalChance(ranges);
  return total >= LEAST_TOTAL && total <= MOST_TOTAL && largestChance(ranges) <= MOST_IN_ONE_RANGE;
}

/** Whether the contract can hold the ranges. */
export function fitsContract({ ranges }: Question): boolean {
  const bytes = new TextEncoder();
  return (
    ranges.length <= MOST_RANGES && ranges.every(({ label }) => bytes.encode(label).length <= LONGEST_LABEL)
  );
}

export function largestChance(ranges: readonly QuestionRange[]): number {
  return Math.max(...ranges.map(({ chance }) => chance)) / totalChance(ranges);
}

function totalChance(ranges: readonly QuestionRange[]): number {
  return ranges.reduce((sum, { chance }) => sum + chance, 0);
}

function readAmount(text: string | null): Amount | null {
  if (text === null) return null;
  const [, minus, whole = "", decimals = "", unit = ""] = AMOUNT.exec(text) ?? [];
  if (minus === undefined) return null;
  const multiplier = PLAIN_UNITS.includes(unit) ? 1 : MULTIPLIERS[unit.toUpperCase()];
  if (multiplier === undefined) return null;
  const size = Number(`${whole.replaceAll(",", "")}.${decimals}`) * multiplier;
  return { value: minus ? -size : size, precision: multiplier / 10 ** decimals.length };
}
