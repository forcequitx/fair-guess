/** How long a scene takes to catch up with the scrollbar, in milliseconds. It smooths the jumps of a
    mouse wheel, and the page itself scrolls as in any other place. */
const FOLLOW_MS = 95;
const LONGEST_FRAME_MS = 50;
const SMALLEST_STEP = 0.0001;

export function wantsLessMotion(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** How far `value` is on the way between two moments, from 0 to 1. */
export function partOf(value: number, [from, to]: readonly [number, number]): number {
  return clamp((value - from) / (to - from));
}

/** Starts and ends slowly. */
export function eased(part: number): number {
  return part * part * (3 - 2 * part);
}

export function between(from: number, to: number, part: number): number {
  return from + (to - from) * part;
}

type Scene = {
  /** Reads the sizes that `draw` needs. Runs first and after every change of size. */
  measure: () => void;
  /** `at` goes from 0 to 1 while the scene is held on the screen. */
  draw: (at: number) => void;
};

/** Follows a tall section whose first child is held on the screen. Gives the way to stop. */
export function followScene(section: HTMLElement, { measure, draw }: Scene): () => void {
  const held = section.firstElementChild;
  if (!held) return () => undefined;
  let frame = 0;
  let last = 0;
  let shown: number | null = null;

  function goal(): number {
    const { top, height } = section.getBoundingClientRect();
    return clamp(-top / Math.max(1, height - (held?.clientHeight ?? 0)));
  }

  function step(now: number): void {
    const aim = goal();
    const passed = Math.min(LONGEST_FRAME_MS, last === 0 ? 0 : now - last);
    const next: number =
      shown === null || Math.abs(aim - shown) < SMALLEST_STEP
        ? aim
        : between(shown, aim, 1 - Math.exp(-passed / FOLLOW_MS));
    if (next !== shown) draw(next);
    shown = next;
    last = now;
    frame = 0;
    if (next === aim) last = 0;
    else plan();
  }

  function plan(): void {
    frame ||= requestAnimationFrame(step);
  }

  function restart(): void {
    measure();
    shown = null;
    plan();
  }

  const observer = new ResizeObserver(restart);
  observer.observe(held);
  addEventListener("scroll", plan, { passive: true });
  /** Letters change their places when the font arrives. */
  let isStopped = false;
  void document.fonts.ready.then(() => void (isStopped || restart()));
  return () => {
    isStopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    removeEventListener("scroll", plan);
  };
}
