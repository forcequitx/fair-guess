const LONGEST = 200;

/** One short line for the log. Stellar's RPC client throws plain objects with a message, not an `Error`. */
export function errorText(error: unknown): string {
  const hasMessage = typeof error === "object" && error !== null && "message" in error;
  const text = String(hasMessage ? error.message : error);
  return text.replaceAll(/\s+/g, " ").slice(0, LONGEST);
}
