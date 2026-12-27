const changes = new EventTarget();
const CHANGED = "changed";

/** Tells every read on the page that the visitor's own transaction changed something. */
export function announceChange(): void {
  changes.dispatchEvent(new Event(CHANGED));
}

export function onChange(listener: () => void): () => void {
  changes.addEventListener(CHANGED, listener);
  return () => changes.removeEventListener(CHANGED, listener);
}
