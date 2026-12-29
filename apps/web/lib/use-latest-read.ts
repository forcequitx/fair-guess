"use client";

import { useEffect, useState } from "react";

import { retryPause } from "@/lib/retry-pause";
import { onChange } from "@/lib/stellar/changes";

type Answer<Value> = { read: unknown; value: Value | undefined; hasFailed: boolean };

/** Reads again and again while the page is visible, and drops the answer of an older read. A new `read`
    starts from nothing, so it must keep its identity between renders. A new `version` also reads at once,
    but the last value stays until then. Without `read` nothing happens yet. */
export function useLatestRead<Value>(
  read: (() => Promise<Value>) | null,
  pauseMs: number,
  version = 0,
): { value: Value | undefined; hasFailed: boolean; readAgain: () => void } {
  const [answer, setAnswer] = useState<Answer<Value>>({ read: null, value: undefined, hasFailed: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!read) return;
    let newest = 0;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function run(): Promise<void> {
      if (!read) return;
      clearTimeout(timer);
      const own = ++newest;
      try {
        const value = await read();
        if (own !== newest) return;
        failures = 0;
        setAnswer({ read, value, hasFailed: false });
      } catch {
        if (own !== newest) return;
        failures += 1;
        setAnswer((before) => ({
          read,
          value: before.read === read ? before.value : undefined,
          hasFailed: true,
        }));
      }
      timer = setTimeout(
        () => void (document.hidden || run()),
        failures === 0 ? pauseMs : retryPause(failures, pauseMs),
      );
    }

    const onVisible = () => void (document.hidden || run());
    void run();
    const stopListening = onChange(() => void run());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      newest = Infinity;
      clearTimeout(timer);
      stopListening();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [read, pauseMs, version, attempt]);

  const isCurrent = read !== null && answer.read === read;
  return {
    value: isCurrent ? answer.value : undefined,
    hasFailed: isCurrent && answer.hasFailed,
    readAgain: () => setAttempt((count) => count + 1),
  };
}
