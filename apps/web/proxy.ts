import { NextResponse, type NextRequest } from "next/server";

import { limitRequests } from "@fair-guess/service-kit/request-limit";

/** Making a page takes the server 20 to 50 ms and a read of the indexer, which does not count the reads of
    the site itself. */
const PAGES_PER_MINUTE = 300;

const secondsToWait = limitRequests(PAGES_PER_MINUTE);

export function proxy(request: NextRequest): NextResponse {
  const wait = secondsToWait(request.headers);
  if (wait === 0) return NextResponse.next();
  const problem = { type: "about:blank", status: 429, title: "Too many requests. Try again soon." };
  return NextResponse.json(problem, {
    status: 429,
    headers: { "Content-Type": "application/problem+json; charset=utf-8", "Retry-After": String(wait) },
  });
}

/** Every page, but not the files of Next.js and those at the top, such as `/icon.svg`. A link that is loaded
    in advance has both headers, takes 1 ms and reads nothing. With only one of them, Next.js makes the
    whole page. The build reads the patterns from this file, so they cannot come from a constant. */
export const config = {
  matcher: [
    { source: "/((?!_next/|[^/]+\\.[^/]+$).*)", missing: [{ type: "header", key: "rsc", value: "1" }] },
    {
      source: "/((?!_next/|[^/]+\\.[^/]+$).*)",
      missing: [{ type: "header", key: "next-router-prefetch", value: "1" }],
    },
  ],
};
