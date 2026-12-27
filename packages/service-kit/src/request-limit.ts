import type { IncomingMessage } from "node:http";

const WINDOW_MS = 60_000;

/** Allows `most` requests a minute from each visitor. Returns the seconds to wait, or 0 when allowed. */
export function limitRequests(most: number): (request: IncomingMessage) => number {
  let counts = new Map<string, number>();
  let windowEndsAt = 0;
  return (request) => {
    const now = Date.now();
    if (now >= windowEndsAt) {
      counts = new Map();
      windowEndsAt = now + WINDOW_MS;
    }
    const visitor = visitorOf(request);
    if (visitor === null) return 0;
    const count = (counts.get(visitor) ?? 0) + 1;
    counts.set(visitor, count);
    return count <= most ? 0 : Math.ceil((windowEndsAt - now) / 1000);
  };
}

/** The network of a visitor. The services listen on the server itself only, so the last address in the
    header comes from Caddy, and a request without the header from the web app itself, which gives `null`. */
export function visitorOf(request: IncomingMessage): string | null {
  const forwarded = request.headers["x-forwarded-for"];
  const last = (Array.isArray(forwarded) ? forwarded.join(",") : forwarded)?.split(",").at(-1)?.trim();
  return last ? networkOf(last) : null;
}

/** One visitor with IPv6 has at least 2^64 addresses, which share their first four groups. */
function networkOf(address: string): string {
  if (!address.includes(":") || address.includes(".")) return address;
  const [start = "", end = ""] = address.split("::");
  const groupsOf = (part: string) => (part === "" ? [] : part.split(":"));
  const first = groupsOf(start);
  const last = groupsOf(end);
  const zeros = Array<string>(Math.max(0, 8 - first.length - last.length)).fill("0");
  return [...first, ...zeros, ...last].slice(0, 4).join(":");
}
