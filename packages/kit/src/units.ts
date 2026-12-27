/** Money, shares and rounded chances have seven decimals in the contract. */
const UNITS_PER_ONE = 10_000_000;

/** Exact for every value the contract accepts, because they stay far below 2^53 units. */
export function toNumber(units: bigint): number {
  return Number(units) / UNITS_PER_ONE;
}

export function toUnits(value: number): bigint {
  return BigInt(Math.round(value * UNITS_PER_ONE));
}
