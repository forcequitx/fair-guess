import { wantsLessMotion } from "@/lib/motion";

/** How strongly a value is pulled to its aim, and how much the movement is braked. Together they let a
    value go a little too far and come back. */
const PULL = 130;
const BRAKE = 15;
const LONGEST_FRAME_S = 1 / 30;
const STILL = 0.001;

type Point = { x: number; y: number };

type Follower = {
  /** How many values follow the mouse. */
  count: number;
  /** The value that each place should reach, for a mouse on the screen or `null` when it left. */
  aim: (mouse: Point | null) => readonly number[];
  draw: (values: readonly number[]) => void;
};

/** Lets values follow the mouse over a scene like soft springs. A finger has no place between two taps, so
    touch screens keep still. Gives the way to stop. */
export function followMouse(scene: HTMLElement, { count, aim, draw }: Follower): () => void {
  if (wantsLessMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return () => undefined;
  const values = new Array<number>(count).fill(0);
  const speeds = new Array<number>(count).fill(0);
  let aims: readonly number[] = values.slice();
  let frame = 0;
  let last = 0;

  function step(now: number): void {
    const passed = Math.min(LONGEST_FRAME_S, last === 0 ? 1 / 120 : (now - last) / 1000);
    let isStill = true;
    aims.forEach((goal, i) => {
      const [value, speed] = [values[i] ?? 0, speeds[i] ?? 0];
      const nextSpeed = speed + ((goal - value) * PULL - speed * BRAKE) * passed;
      const next = value + nextSpeed * passed;
      const hasArrived = Math.abs(goal - next) < STILL && Math.abs(nextSpeed) < STILL * 10;
      values[i] = hasArrived ? goal : next;
      speeds[i] = hasArrived ? 0 : nextSpeed;
      isStill &&= hasArrived;
    });
    draw(values);
    last = isStill ? 0 : now;
    frame = isStill ? 0 : requestAnimationFrame(step);
  }

  function goTo(mouse: Point | null): void {
    aims = aim(mouse);
    frame ||= requestAnimationFrame(step);
  }

  const onMove = ({ clientX, clientY }: PointerEvent) => goTo({ x: clientX, y: clientY });
  const onLeave = () => goTo(null);
  scene.addEventListener("pointermove", onMove, { passive: true });
  scene.addEventListener("pointerleave", onLeave);
  return () => {
    cancelAnimationFrame(frame);
    scene.removeEventListener("pointermove", onMove);
    scene.removeEventListener("pointerleave", onLeave);
  };
}
