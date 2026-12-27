import { config } from "./config.ts";

const REPEAT_AFTER_MS = 60 * 60_000;
const TIMEOUT_MS = 10_000;

const lastSent = new Map<string, number>();

export function log(text: string): void {
  console.log(`${new Date().toISOString()} ${text}`);
}

/** Logs a problem and tells the owner, at most once an hour for the same text. */
export async function warn(text: string): Promise<void> {
  const now = Date.now();
  for (const [sent, time] of lastSent) if (now - time >= REPEAT_AFTER_MS) lastSent.delete(sent);
  if (lastSent.has(text)) return;
  lastSent.set(text, now);
  log(`WARNING ${text}`);
  if (!config.WARNING_URL) return;
  try {
    await fetch(config.WARNING_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: `Fair Guess keeper: ${text}` }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    log("WARNING the last warning could not be delivered");
  }
}
