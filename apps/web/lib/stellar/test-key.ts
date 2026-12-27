/** Where this browser keeps the key of its test wallet. */
const STORAGE_NAME = "fair-guess:test-wallet";

export function readTestKey(): string | null {
  return localStorage.getItem(STORAGE_NAME);
}

export function saveTestKey(secret: string): void {
  localStorage.setItem(STORAGE_NAME, secret);
}

export function forgetTestKey(): void {
  localStorage.removeItem(STORAGE_NAME);
}
