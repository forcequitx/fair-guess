import { setTimeout as wait } from "node:timers/promises";

import { errorText } from "./error-text.ts";
import { retryDelay } from "./sleep.ts";

const TIMEOUT_MS = 10_000;
const MOST_ATTEMPTS = 3;
/** A service that asks to wait longer than this is given up on, because every caller reads again later. */
const LONGEST_WAIT_MS = 30_000;

type Answer =
  | { kind: "read"; json: unknown }
  /** `waitMs` is the pause that the service asked for, or 0. */
  | { kind: "failed"; reason: string; isTemporary: boolean; waitMs: number };

/** Reads JSON from another service. A request that finds no answer, a full queue (429) or a broken server
    (5xx) is sent again, so it must not change anything there. */
export async function fetchJson(url: URL): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    const answer = await ask(url);
    if (answer.kind === "read") return answer.json;
    if (!answer.isTemporary || attempt === MOST_ATTEMPTS) throw new Error(`${url.host} ${answer.reason}`);
    await wait(Math.max(retryDelay(attempt), answer.waitMs));
  }
}

async function ask(url: URL): Promise<Answer> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    /** The answer can still break off while it is read. */
    if (response.ok) return { kind: "read", json: await response.json() };
    const { status, headers } = response;
    /** A date instead of seconds gives no number, and then the usual pause has to do. */
    const waitMs = Number(headers.get("Retry-After")) * 1000 || 0;
    return {
      kind: "failed",
      reason: `answered ${status}`,
      isTemporary: (status === 429 || status >= 500) && waitMs <= LONGEST_WAIT_MS,
      waitMs,
    };
  } catch (error) {
    return { kind: "failed", reason: `could not be read: ${errorText(error)}`, isTemporary: true, waitMs: 0 };
  }
}
