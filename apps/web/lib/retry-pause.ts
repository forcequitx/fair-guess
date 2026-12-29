const FIRST_MS = 5_000;

/** How long a page waits after a failed read. The pause doubles with each further failure, and differs a
    little between visitors, so that they do not all come back in the same moment. */
export function retryPause(failures: number, longestMs: number): number {
  return Math.min(longestMs, FIRST_MS * 2 ** (failures - 1) * (1 + Math.random() / 2));
}
