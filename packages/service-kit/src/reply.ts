import type { ServerResponse } from "node:http";

/** All data is public and needs no cookie, so the pages of every website may read the answers. */
export const PUBLIC_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
};

/** The data can change at any moment, so nothing may keep the answer. */
export function sendJson(response: ServerResponse, json: string): void {
  response.writeHead(200, {
    ...PUBLIC_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(json);
}

/** Answers with an error in the format of RFC 9457. The log holds the cause under the same request ID. */
export function sendProblem(
  response: ServerResponse,
  problem: { status: number; title: string; requestId: string },
  headers: Record<string, string> = {},
): void {
  response.writeHead(problem.status, {
    ...PUBLIC_HEADERS,
    /** A browser hides this header from other websites unless it is named here. */
    "Access-Control-Expose-Headers": "Retry-After",
    "Content-Type": "application/problem+json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify({ type: "about:blank", ...problem }));
}
