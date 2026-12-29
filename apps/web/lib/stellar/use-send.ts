"use client";

import { useRef, useState } from "react";

import type * as operations from "@fair-guess/kit/operation";
import type { SendStage } from "@fair-guess/kit/send";

import type { SendOutcome } from "@/lib/stellar/send-from-wallet";
import { currentAddress } from "@/lib/stellar/wallet";

export type SendState = { kind: "idle" } | { kind: "working"; stage: SendStage } | SendOutcome;

/** Makes the operations of a transaction with the functions of the kit, which load only for this. */
type Build = (kit: typeof operations, address: string) => operations.Operation[];

export type Sending = {
  state: SendState;
  /** Resolves to `null` when another transaction is still on its way. */
  run: (build: Build) => Promise<SendOutcome | null>;
  /** Stops waiting for the signature. A transaction that is already signed goes on. */
  cancel: () => void;
  /** Forgets why the last transaction failed. One that may still arrive stays. */
  clearProblem: () => void;
};

/** Sends one transaction at a time from the connected wallet and follows it to its end. */
export function useSend(): Sending {
  const [state, setState] = useState<SendState>({ kind: "idle" });
  /** The transaction on its way. State arrives a moment later, so only this stops a second click in the
      same moment. */
  const current = useRef<AbortController | null>(null);

  async function send(build: Build, cancel: AbortSignal): Promise<SendOutcome> {
    const address = currentAddress();
    if (!address) return { kind: "problem", problem: { kind: "disconnected" } };
    const loaded = await Promise.all([
      import("@fair-guess/kit/operation"),
      import("@/lib/stellar/send-from-wallet"),
    ]).catch(() => null);
    if (!loaded) return { kind: "problem", problem: { kind: "unreachable" } };
    const [kit, { sendFromWallet }] = loaded;
    const onStage = (stage: SendStage) => setState({ kind: "working", stage });
    return sendFromWallet(address, build(kit, address), onStage, cancel);
  }

  async function run(build: Build): Promise<SendOutcome | null> {
    if (current.current) return null;
    const controller = new AbortController();
    current.current = controller;
    setState({ kind: "working", stage: "preparing" });
    const outcome = await send(build, controller.signal);
    setState(outcome);
    current.current = null;
    return outcome;
  }

  function clearProblem(): void {
    setState((last) =>
      last.kind === "problem" && last.problem.kind !== "unconfirmed" ? { kind: "idle" } : last,
    );
  }

  return { state, run, cancel: () => current.current?.abort(), clearProblem };
}
