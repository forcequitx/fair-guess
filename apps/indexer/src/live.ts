/** What changed, for the visitors with an open connection. */
export type Update = {
  change: number;
  /** JSON of the changed markets. */
  markets: readonly string[];
  /** The traders whose positions changed. */
  traders: readonly string[];
  hasNewRates: boolean;
};

const listeners = new Set<(update: Update) => void>();

export function announce(update: Update): void {
  for (const listener of listeners) listener(update);
}

export function onUpdate(listener: (update: Update) => void): void {
  listeners.add(listener);
}
