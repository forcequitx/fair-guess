import type { IncomingMessage } from "node:http";

/** A service gets a request of Node.js, and the web app has the headers of a web request. */
type Source = IncomingMessage | Headers;

/** `narrow` is one IPv4 address, or an IPv6 /64, which is what a phone or a home gets. `wide` is the IPv6
    /48 around it, which one customer can own alone or thousands of phones can share. */
export type Networks = { narrow: string; wide: string | null };

/** How many times the limit of a narrow network a wide one may usually use. */
export const WIDE_FACTOR = 10;
const WINDOW_MS = 60_000;
const HEADER = "x-forwarded-for";

/** Allows `most` requests a minute from each narrow network, and `wideFactor` times as many from a wide one.
    Returns the seconds to wait, or 0 when allowed. */
export function limitRequests(most: number, wideFactor = WIDE_FACTOR): (source: Source) => number {
  let narrow = new Map<string, number>();
  let wide = new Map<string, number>();
  let windowEndsAt = 0;
  return (source) => {
    const now = Date.now();
    if (now >= windowEndsAt) {
      narrow = new Map();
      wide = new Map();
      windowEndsAt = now + WINDOW_MS;
    }
    const networks = networksOf(source);
    if (networks === null) return 0;
    const isOverNarrow = countOne(narrow, networks.narrow) > most;
    const isOverWide = networks.wide !== null && countOne(wide, networks.wide) > most * wideFactor;
    return isOverNarrow || isOverWide ? Math.ceil((windowEndsAt - now) / 1000) : 0;
  };
}

function countOne(counts: Map<string, number>, key: string): number {
  const count = (counts.get(key) ?? 0) + 1;
  counts.set(key, count);
  return count;
}

/** The programs listen on the server itself only, so the last address in the header comes from Caddy. A
    request from the same computer has no header, or its own address from Next.js, and gives `null`. */
export function networksOf(source: Source): Networks | null {
  const address = lastForwarded(source);
  if (!address || isLocal(address)) return null;
  if (!address.includes(":") || address.includes(".")) return { narrow: address, wide: null };
  const groups = groupsOfAddress(address);
  return { narrow: groups.slice(0, 4).join(":"), wide: groups.slice(0, 3).join(":") };
}

function lastForwarded(source: Source): string | undefined {
  const value = source instanceof Headers ? source.get(HEADER) : source.headers[HEADER];
  return (Array.isArray(value) ? value.join(",") : value)?.split(",").at(-1)?.trim();
}

function isLocal(address: string): boolean {
  return address === "::1" || address.startsWith("127.") || address.startsWith("::ffff:127.");
}

/** All eight groups of an IPv6 address, in which `::` stands for groups of zeros. */
function groupsOfAddress(address: string): string[] {
  const [start = "", end = ""] = address.split("::");
  const groupsOf = (part: string) => (part === "" ? [] : part.split(":"));
  const first = groupsOf(start);
  const last = groupsOf(end);
  const zeros = Array<string>(Math.max(0, 8 - first.length - last.length)).fill("0");
  return [...first, ...zeros, ...last];
}
