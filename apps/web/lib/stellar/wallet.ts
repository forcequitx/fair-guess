"use client";

import { useSyncExternalStore } from "react";
import * as v from "valibot";

import type { Result } from "@fair-guess/kit/result";

import { forgetStored, readStored, store } from "@/lib/browser-storage";
import { WALLET_STORAGE_NAME } from "@/lib/stellar/remembered-wallet";
import { forgetTestKey } from "@/lib/stellar/test-key";

/** Both kinds of wallet need the Stellar SDK, which is large, so their code loads when it is used. */
const loadTestWallet = () => import("@/lib/stellar/test-wallet");
const loadWalletKit = () => import("@/lib/stellar/wallet-kit");

const accountSchema = v.object({
  /** The test wallet of this browser, or one that a visitor brings. */
  kind: v.picklist(["test", "own"]),
  name: v.string(),
  address: v.pipe(v.string(), v.regex(/^G[A-Z2-7]{55}$/)),
});
type Account = v.InferOutput<typeof accountSchema>;

export type Wallet =
  { status: "reconnecting" } | { status: "disconnected" } | ({ status: "connected" } & Account);

const TEST_WALLET_NAME = "Test wallet";

const RECONNECTING: Wallet = { status: "reconnecting" };
let wallet: Wallet = RECONNECTING;
const listeners = new Set<() => void>();

function update(next: Wallet): void {
  wallet = next;
  if (next.status === "connected") {
    const { kind, name, address } = next;
    /** In a browser that keeps nothing, the wallet stays connected until the page closes. */
    store(WALLET_STORAGE_NAME, JSON.stringify({ kind, name, address }));
  } else {
    forgetStored(WALLET_STORAGE_NAME);
  }
  for (const listener of listeners) listener();
}

function findAccount(): Wallet {
  const saved = v.safeParse(
    v.pipe(v.string(), v.parseJson(), accountSchema),
    readStored(WALLET_STORAGE_NAME),
  );
  return saved.success ? { status: "connected", ...saved.output } : { status: "disconnected" };
}

/** Another tab of the site connected, disconnected or deleted a wallet. The name is `null` when the browser
    cleared everything. */
function followOtherTabs({ key }: StorageEvent): void {
  if (key !== null && key !== WALLET_STORAGE_NAME) return;
  wallet = findAccount();
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", followOtherTabs);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", followOtherTabs);
  };
}

function read(): Wallet {
  if (wallet.status === "reconnecting") wallet = findAccount();
  return wallet;
}

export function useWallet(): Wallet {
  return useSyncExternalStore(subscribe, read, () => RECONNECTING);
}

/** The address of the connected wallet, or `null`. */
export function useAddress(): string | null {
  const current = useWallet();
  return current.status === "connected" ? current.address : null;
}

/** The same address for work that goes on without a component. */
export function currentAddress(): string | null {
  return wallet.status === "connected" ? wallet.address : null;
}

/** The wallet that was asked last for its address. A wallet can answer long after the visitor chose another
    one, and that answer must not replace the later choice. */
let askedId: string | null = null;

/** Opens the test wallet of this browser, or makes one, and returns its address. `null` when the browser
    does not keep its key. */
export async function openTestWallet(): Promise<string | null> {
  askedId = null;
  const address = (await loadTestWallet()).createTestWallet();
  if (address === null) return null;
  update({ status: "connected", kind: "test", name: TEST_WALLET_NAME, address });
  return address;
}

/** `replaced` means that the visitor has chosen another wallet since. */
export async function openWallet(id: string, name: string): Promise<Result<null, "declined" | "replaced">> {
  askedId = id;
  try {
    const address = await (await loadWalletKit()).connectWallet(id);
    if (askedId !== id) return { ok: false, error: "replaced" };
    askedId = null;
    update({ status: "connected", kind: "own", name, address });
    return { ok: true, value: null };
  } catch {
    return { ok: false, error: askedId === id ? "declined" : "replaced" };
  }
}

export function disconnect(): void {
  if (wallet.status === "connected" && wallet.kind === "own") {
    /** When this fails, the next wallet replaces what the kit remembers. */
    loadWalletKit()
      .then((kit) => kit.forgetWallet())
      .catch(() => {});
  }
  update({ status: "disconnected" });
}

/** The money in a test wallet cannot be reached again after this. */
export function deleteTestWallet(): void {
  forgetTestKey();
  disconnect();
}

/** Why a transaction was not signed. `wrong-signer` is a signature that does not fit the account. */
export type SignerProblem = "disconnected" | "wrong-network" | "wrong-signer";

export type Signer = {
  address: string;
  sign: (text: string) => Promise<string>;
  /** Why the last signature was not usable, when it was not simply declined. */
  problem: () => SignerProblem | null;
};

/** Checks the wallet right before a signature, because its owner can switch account or network any time. */
export async function readySigner(): Promise<Result<Signer, SignerProblem>> {
  if (wallet.status !== "connected") return { ok: false, error: "disconnected" };
  const { address, kind } = wallet;
  if (kind === "test") {
    const { signWithTestWallet } = await loadTestWallet();
    const sign = (text: string) => Promise.resolve(signWithTestWallet(text));
    return { ok: true, value: { address, sign, problem: () => null } };
  }
  const { isSignedBy, mayBeOnTestnet, signWithWallet } = await loadWalletKit();
  if (!(await mayBeOnTestnet())) return { ok: false, error: "wrong-network" };
  let problem: SignerProblem | null = null;
  async function sign(text: string): Promise<string> {
    const signed = await signWithWallet(text, address);
    if (isSignedBy(address, signed)) return signed;
    problem = "wrong-signer";
    throw new Error("the signature does not fit the account");
  }
  return { ok: true, value: { address, sign, problem: () => problem } };
}
