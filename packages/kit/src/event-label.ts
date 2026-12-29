/** The two ends of a range as Polymarket names it. `null` is an open end. An end is not included in a
    range named with "<" or ">". */
export type Ends = { low: string | null; high: string | null; isIncluded: boolean };

/** The word "to" between two numbers is not a unit. */
const NUMBER = String.raw`[-−]?\$?[\d,]*\.?\d+(?:\s?(?!to\b)(?:[A-Za-z]+|%|°[CF]))?`;
const BELOW = new RegExp(`^([<≤])\\s*(${NUMBER})$`);
const ABOVE = new RegExp(`^([>≥])\\s*(${NUMBER})$`);
const OR_BELOW = new RegExp(`^(${NUMBER}) or (?:below|fewer|less|lower)$`, "i");
const OR_ABOVE = new RegExp(`^(${NUMBER})(?:\\s?\\+| or (?:above|higher|more|greater))$`, "i");
const BETWEEN = new RegExp(`^(${NUMBER})\\s*(?:-|–|—|\\bto\\b)\\s*(${NUMBER})$`, "i");
const ONE = new RegExp(`^${NUMBER}$`);
/** The unit at the end of a number, such as "M" or "°C". */
const UNIT = /\d\s?([A-Za-z]+|%|°[CF])$/;

/** Reads names such as "<$4.50", "≤3.2%", "19°C or below", "340-359", "225-250M", "38°F to 39°F", "20°C"
    and "580+". Gives `null` for anything else. */
export function endsOf(label: string): Ends | null {
  const text = label.trim();
  const below = BELOW.exec(text);
  if (below?.[2]) return { low: null, high: below[2], isIncluded: below[1] === "≤" };
  const above = ABOVE.exec(text);
  if (above?.[2]) return { low: above[2], high: null, isIncluded: above[1] === "≥" };
  const orBelow = OR_BELOW.exec(text);
  if (orBelow?.[1]) return { low: null, high: orBelow[1], isIncluded: true };
  const orAbove = OR_ABOVE.exec(text);
  if (orAbove?.[1]) return { low: orAbove[1], high: null, isIncluded: true };
  if (ONE.test(text)) return { low: text, high: text, isIncluded: true };

  const [, low, high] = BETWEEN.exec(text) ?? [];
  if (!low || !high) return null;
  /** "225-250M" counts both ends in millions. */
  const unit = UNIT.exec(high)?.[1] ?? "";
  return { low: UNIT.test(low) ? low : low + unit, high, isIncluded: true };
}

/** One name for neighbouring ranges, such as "300-399" for "300-319" up to "380-399". */
export function joinLabels(first: string, last: string): string {
  if (first === last) return first;
  const [from, to] = [endsOf(first), endsOf(last)];
  if (!from || !to) return `${first} to ${last}`;
  if (from.low === null) return to.high === null ? "Any result" : `Up to ${to.high}`;
  if (to.high === null) return `${from.low}+`;
  /** A dash next to a minus sign or a degree sign is hard to read. */
  return /^[-−]|[%°]/.test(from.low) ? `${from.low} to ${to.high}` : `${from.low}-${to.high}`;
}
