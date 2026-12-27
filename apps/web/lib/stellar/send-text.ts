import type { ContractError } from "@fair-guess/kit/contract-error";
import type { SendStage } from "@fair-guess/kit/send";

import type { SendOutcome } from "@/lib/stellar/send-from-wallet";

export type Problem = Extract<SendOutcome, { kind: "problem" }>["problem"];

export const SEND_STAGE_TEXT: Record<SendStage, string> = {
  preparing: "Preparing the order…",
  signing: "Waiting for a signature…",
  confirming: "Confirming on Stellar…",
};

const REFUSAL_TEXT: Partial<Record<ContractError, string>> = {
  TradingEnded: "Trading has closed for this market.",
  QuoteExpired:
    "The quote expired. Review the updated numbers and try again. If this repeats, the clock of this device may be wrong.",
  CostAboveLimit: "The price moved by more than 2%. Review the updated numbers and try again.",
  ForecastLimit: "This order would make one of the ranges almost impossible. Enter a smaller amount.",
  TradeTooSmall: "This order is below the $0.10 minimum.",
  NotEnoughShares: "The wallet does not hold that many of these shares.",
  TooMuchWork: "This order has too many parts for one transaction. Choose fewer separate ranges.",
  TokenRefused: "The wallet does not hold enough test USDC for this order.",
  NotClosed: "This market has not closed yet.",
  AlreadyFinished: "This market already has its result.",
  PriceMissing: "The closing prices have not arrived yet. Try again in a minute.",
  PriceFrozen: "The price did not move, so this market can only be refunded.",
  CanBeSettled: "A valid price is available, so this market cannot be refunded.",
  AlreadyPaid: "This payout has already been collected.",
};

export function refusalText(reason: ContractError): string {
  return REFUSAL_TEXT[reason] ?? "The market did not accept this order. Reload the page and try again.";
}

export function problemText(problem: Problem): string {
  switch (problem.kind) {
    case "refused":
      return refusalText(problem.reason);
    case "declined":
      return "The request was declined in the wallet. Nothing was sent.";
    case "disconnected":
      return "Connect a wallet to continue.";
    case "wrong-network":
      return "The wallet is on another network. Switch it to Testnet and try again.";
    case "wrong-signer":
      return "The wallet signed with another account or for another network. Select the connected account and Testnet in the wallet, then try again. Nothing was sent.";
    case "no-account":
      return "This account does not exist on testnet yet. Add test money first.";
    case "not-enough-xlm":
      return "The wallet does not hold enough test XLM for the network fee.";
    case "unreachable":
      return "Stellar could not be reached. Nothing was sent. Try again.";
    case "expired":
      return "The transaction expired before it was accepted. Nothing changed. Try again.";
    case "failed":
      return "The market changed before the transaction arrived. Review the numbers and try again.";
    case "unconfirmed":
      return "Stellar has not confirmed the transaction yet. Check its status before sending another one.";
  }
}
