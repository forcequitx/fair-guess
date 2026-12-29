"use client";

import { useState } from "react";

import type { Market, Position } from "@fair-guess/kit/market";
import { type Estimate, estimateTrade, situationOf } from "@fair-guess/kit/trade";

import { formatExactNumber } from "@/lib/format";
import { holdingsOf } from "@/lib/position";
import { likelySpan } from "@/lib/range-choice";
import { mostToSell, planTicket, type TicketChoice } from "@/lib/ticket";

/** The chance of the ranges that are chosen at the start. */
const STARTING_CHANCE = 0.5;

export type Ticket = TicketChoice & {
  text: string;
  problem: string | null;
  /** The trade as it would be now. `null` while there is none. */
  trade: { estimate: Estimate; shares: number } | null;
  /** How many shares of the choice the trader could sell. */
  held: number;
  /** A new choice empties the amount of the other action, because one is dollars and the other shares. */
  choose: (part: Partial<TicketChoice>) => void;
  type: (text: string) => void;
  /** Fills in a part of the shares that can be sold, from 0 to 1. */
  typeHeld: (part: number) => void;
};

/** The ticket of one market. `start` is what the address of the page asks for. `onEdit` runs whenever the
    visitor changes the order. */
export function useTicket(
  market: Market,
  position: Position | null,
  now: number,
  start: Partial<TicketChoice>,
  onEdit: () => void,
): Ticket {
  const [choice, setChoice] = useState<TicketChoice>(() => ({
    action: start.action ?? "buy",
    span: start.span ?? likelySpan(market.chances, STARTING_CHANCE),
  }));
  /** The time stays with the text. The shares for an amount depend on it, and must not change by themselves. */
  const [typed, setTyped] = useState({ text: "", at: now });

  const situation = situationOf(market, position, now);
  const held = mostToSell(situation, choice.span);
  const plan = planTicket(situationOf(market, position, typed.at), choice, typed.text);
  function type(text: string): void {
    onEdit();
    setTyped({ text, at: now });
  }

  return {
    ...choice,
    text: typed.text,
    problem: plan && !plan.ok ? plan.problem : null,
    trade: plan?.ok
      ? { estimate: estimateTrade(situation, plan.estimate.orders), shares: plan.shares }
      : null,
    held,
    choose: (part) => {
      const next = { ...choice, ...part };
      const changesUnit = next.action !== choice.action;
      /** Only shares that are held can be sold, so a sale starts with some of them. */
      if (changesUnit && next.action === "sell" && mostToSell(situation, next.span) === 0) {
        const { first, last } = holdingsOf(situation.shares)[0] ?? next.span;
        next.span = { first, last };
      }
      setChoice(next);
      type(changesUnit || next.action === "sell" ? "" : typed.text);
    },
    type,
    typeHeld: (part) => type(formatExactNumber(part === 1 ? held : Math.floor(held * part * 100) / 100)),
  };
}
