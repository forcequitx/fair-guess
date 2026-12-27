/** A question that Polymarket splits into 30 yes/no markets: how many posts Elon Musk makes in the week
    from December 25, 2026. The prices are those of December 26, 2026, in dollars. */
const PRICES = [
  0, 0, 0.0005, 0.0005, 0.0005, 0.0005, 0.0005, 0.0015, 0.0025, 0.0035, 0.0055, 0.0115, 0.027, 0.045, 0.075,
  0.105, 0.135, 0.125, 0.125, 0.105, 0.065, 0.0505, 0.036, 0.025, 0.0145, 0.011, 0.007, 0.004, 0.0025, 0.0045,
];
const WIDTH = 20;
/** The range of the example trader, in posts. */
const [VIEW_FROM, VIEW_TO] = [280, 399];
/** A large trade in one pool multiplies the chances of its ranges, and then all are scaled to 100% again. */
const TRADE_FACTOR = 1.6;

const isInView = (range: number) => range * WIDTH >= VIEW_FROM && range * WIDTH < VIEW_TO;

function toChances(weights: number[]): number[] {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / total);
}

function nameOf(range: number): string {
  if (range === 0) return `Below ${WIDTH}`;
  if (range === PRICES.length - 1) return `${range * WIDTH}+`;
  return `${range * WIDTH}–${(range + 1) * WIDTH - 1}`;
}

const before = toChances(PRICES);
const after = toChances(before.map((chance, range) => (isInView(range) ? chance * TRADE_FACTOR : chance)));
const highest = Math.max(...before, ...after);

export const YES_NO_RANGES = before.map((chance, range) => ({
  name: nameOf(range),
  /** The heights before and after the trade, from 0 to 1. */
  before: chance / highest,
  after: (after[range] ?? 0) / highest,
  isInView: isInView(range),
}));

export const YES_NO_VIEW = {
  name: `${VIEW_FROM} to ${VIEW_TO} posts`,
  first: VIEW_FROM / WIDTH,
  trades: YES_NO_RANGES.filter((range) => range.isInView).length,
};
