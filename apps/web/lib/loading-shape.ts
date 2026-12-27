/** Every price market opens as a hill of this shape, so a forecast that is still loading looks like one. */

const COLUMNS = 20;
const MIDDLE = (COLUMNS - 1) / 2;
const SPREAD = 3.6;
const LOWEST = 4;

/** The heights of the columns, in percent of the highest. */
export const LOADING_HEIGHTS: readonly number[] = Array.from({ length: COLUMNS }, (_, i) =>
  Math.round(LOWEST + (100 - LOWEST) * Math.exp(-(((i - MIDDLE) / SPREAD) ** 2) / 2)),
);
