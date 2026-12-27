import { type ChangesAnswer, readChanges } from "@/lib/api";
import { knownMarkets } from "@/lib/known-markets";

const EVERY_MS = 10_000;
const LONGEST_PAUSE_MS = 60_000;

type Listener = {
  onAnswer: (changes: ChangesAnswer) => void;
  onFailure: () => void;
};

/** Asks for the changes at fixed times, while the live connection does not work. Returns a function that
    ends it, after which no answer arrives any more. */
export function pollChanges({ onAnswer, onFailure }: Listener): () => void {
  let isOver = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function ask(): Promise<void> {
    const { until } = knownMarkets.read();
    const answer = until === null ? null : await readChanges(until).catch(() => null);
    if (isOver) return;
    failures = answer ? 0 : failures + 1;
    const longest = Math.min(LONGEST_PAUSE_MS, EVERY_MS * 2 ** failures);
    const pause = answer ? EVERY_MS : longest / 2 + (Math.random() * longest) / 2;
    timer = setTimeout(() => void ask(), pause);
    if (answer) onAnswer(answer);
    else onFailure();
  }

  void ask();
  return () => {
    isOver = true;
    clearTimeout(timer);
  };
}
