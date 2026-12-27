"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 1_000;

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick(): void {
  for (const listener of listeners) listener();
}

/** One timer serves every component, so all of them move on in the same render. */
function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) timer = setInterval(tick, TICK_MS);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) clearInterval(timer);
  };
}

/** The current time in Unix seconds. With a longer `step`, the component renders again only when a multiple
    of it passes. The HTML from the server has no time, so it must not contain anything that shows it. */
export function useNow(step = 1): number {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 1000 / step) * step,
    () => 0,
  );
}
