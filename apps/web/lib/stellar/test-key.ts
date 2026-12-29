import { forgetStored, readStored, store } from "@/lib/browser-storage";

/** Where this browser keeps the key of its test wallet. */
const STORAGE_NAME = "fair-guess:test-wallet";

export function readTestKey(): string | null {
  return readStored(STORAGE_NAME);
}

/** `false` when the browser does not keep it. */
export function saveTestKey(secret: string): boolean {
  return store(STORAGE_NAME, secret);
}

export function forgetTestKey(): void {
  forgetStored(STORAGE_NAME);
}
