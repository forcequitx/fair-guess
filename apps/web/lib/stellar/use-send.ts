"use client";

import { useRef, useState } from "react";

import type * as operations from "@fair-guess/kit/operation";
import type { SendStage } from "@fair-guess/kit/send";

import type { SendOutcome } from "@/lib/stellar/send-from-wallet";
import { currentAddress } from "@/lib/stellar/wallet";

export type SendState = { kind: "idle" } | { kind: "working"; stage: SendStage } | SendOutcome;

/** Makes the operations of a transaction with the functions of the kit, which load only for this. */
type Build = (kit: typeof operations, address: string) => operations.Operation[];

/** Sends one transaction at a time from the connected wallet and follows it to its end. */
export function useSend(): {
  state: SendState;
  /** Resolves to `null` when another transaction is still on its way. */
  run: (build: Build) => Promise<SendOutcome | null>;
} {
  const [state, setState] = useState<SendState>({ kind: "idle" });
  /** State arrives a moment later, so only this stops a second click in the same moment. */
  const isBusy = useRef(false);

  async function send(build: Build): Promise<SendOutcome> {
    const address = currentAddress();
    if (!address) return { kind: "problem", problem: { kind: "disconnected" } };
    const loaded = await Promise.all([
      import("@fair-guess/kit/operation"),
      import("@/lib/stellar/send-from-wallet"),
    ]).catch(() => null);
    if (!loaded) return { kind: "problem", problem: { kind: "unreachable" } };
    const [kit, { sendFromWallet }] = loaded;
    return sendFromWallet(address, build(kit, address), (stage) => setState({ kind: "working", stage }));
  }

  async function run(build: Build): Promise<SendOutcome | null> {
    if (isBusy.current) return null;
    isBusy.current = true;
    setState({ kind: "working", stage: "preparing" });
    const outcome = await send(build);
    setState(outcome);
    isBusy.current = false;
    return outcome;
  }

  return { state, run };
}
