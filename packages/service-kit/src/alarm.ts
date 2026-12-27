/** A pause that something else can end. A ring while nobody waits ends the next pause at once. */
export type Alarm = { ring: () => void; wait: (milliseconds: number) => Promise<void> };

export function setAlarm(stop: AbortSignal): Alarm {
  let hasRung = false;
  let finish: (() => void) | null = null;

  function ring(): void {
    hasRung = true;
    finish?.();
  }

  async function wait(milliseconds: number): Promise<void> {
    if (!hasRung && !stop.aborted) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, milliseconds);
        finish = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    }
    finish = null;
    hasRung = false;
  }

  stop.addEventListener("abort", ring, { once: true });
  return { ring, wait };
}
