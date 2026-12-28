import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import * as v from "valibot";

import { sendJson, sendProblem } from "@fair-guess/service-kit/reply";
import { limitRequests } from "@fair-guess/service-kit/request-limit";

import { answerFor } from "./routes.ts";
import { hasRoomFor, openStream } from "./stream.ts";

const REQUESTS_PER_MINUTE = 600;
const RETRY_STREAM_AFTER_SECONDS = "30";

const change = v.pipe(v.string(), v.regex(/^\d{1,15}$/), v.transform(Number));
const secondsToWait = limitRequests(REQUESTS_PER_MINUTE);

export const server = createServer((request, response) => {
  const requestId = randomUUID();
  try {
    answer(request, response, requestId);
  } catch (error) {
    console.error(`${new Date().toISOString()} ${requestId}`, error);
    if (response.headersSent) response.destroy();
    else sendProblem(response, { status: 500, title: "Something went wrong on the server.", requestId });
  }
});
server.requestTimeout = 10_000;

function answer(request: IncomingMessage, response: ServerResponse, requestId: string): void {
  const refuse = (status: number, title: string, headers?: Record<string, string>) =>
    sendProblem(response, { status, title, requestId }, headers);

  if (request.method !== "GET") return refuse(405, "Only GET is allowed here.", { Allow: "GET" });
  const wait = secondsToWait(request);
  if (wait > 0) return refuse(429, "Too many requests. Try again soon.", { "Retry-After": String(wait) });

  const url = new URL(request.url ?? "/", "http://localhost");
  if (url.pathname === "/api/stream") {
    /** A browser that comes back by itself says in the header which message it got last. */
    const since = v.safeParse(change, request.headers["last-event-id"] ?? url.searchParams.get("since"));
    if (!since.success) return refuse(400, "The number of the last change is missing.");
    if (hasRoomFor(request)) return openStream(request, response, since.output);
    return refuse(503, "Too many open connections.", { "Retry-After": RETRY_STREAM_AFTER_SECONDS });
  }
  const found = answerFor(url);
  if ("json" in found) sendJson(response, found.json);
  else refuse(found.status, found.title);
}
