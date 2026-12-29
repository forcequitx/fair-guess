import type { ContractError } from "@fair-guess/kit/contract-error";
import type { SendStage } from "@fair-guess/kit/send";

import type { SendOutcome } from "@/lib/stellar/send-from-wallet";

export type Problem = Extract<SendOutcome, { kind: "problem" }>["problem"];

export const SEND_STAGE_TEXT: Record<SendStage, string> = {
  preparing: "Preparing the transaction…",
  signing: "Waiting for a signature…",
  confirming: "Confirming on Stellar…",
};

/** For the narrow button of a table row, which must not grow while it works. */
export const SHORT_STAGE_TEXT: Record<SendStage, string> = {
  preparing: "Preparing…",
  signing: "Signing…",
  confirming: "Confirming…",
};

/** The messages of this file have up to 60 letters, which are two lines in the narrow form of an order. */
const REFUSAL_TEXT: Partial<Record<ContractError, string>> = {
  TradingEnded: "Trading has closed for this market.",
  QuoteExpired: "The quote expired. Try again, or check the device clock.",
  CostAboveLimit: "The price moved too far. Try again, or enter a little less.",
  ForecastLimit: "This order is too large for the market. Enter less.",
  TradeTooSmall: "This order is below the $0.10 minimum.",
  NotEnoughShares: "The wallet does not hold that many of these shares.",
  TooMuchWork: "Too many separate ranges for one order. Choose fewer.",
  TokenRefused: "There is not enough test USDC. Add test money first.",
  BackingOutOfRange: "The pool must be between $100 and $100,000.",
  DurationOutOfRange: "This result time is not possible. Check the device clock.",
  CloseNotOnPriceTime: "The result must come at a full five minutes, such as 17:05.",
  OpeningPriceUnavailable: "Reflector has no recent price. Try again in a few minutes.",
  NotClosed: "This market has not closed yet.",
  AlreadyFinished: "This market already has its result.",
  PriceMissing: "The closing prices are not here yet. Try again in a minute.",
  PriceFrozen: "The price stood still. This market can only be refunded.",
  FeedFailed: "Reflector does not answer. Try again later.",
  CanBeSettled: "There is a valid price, so a refund is not possible.",
  NotFinished: "This market has no result yet.",
  AlreadyPaid: "This payout has already been collected.",
  PositionsUnpaid: "Some traders are not paid yet. The pool comes after them.",
};

export function refusalText(reason: ContractError): string {
  return REFUSAL_TEXT[reason] ?? "The contract refused this. Reload the page and try again.";
}

export function problemText(problem: Problem): string {
  switch (problem.kind) {
    case "refused":
      return refusalText(problem.reason);
    case "declined":
      return "The transaction was not signed. Nothing was sent.";
    case "no-signature":
      return "No signature arrived. Allow pop-up windows and try again.";
    case "disconnected":
      return "Connect a wallet to continue.";
    case "wrong-network":
      return "The wallet is on another network. Switch it to Testnet.";
    case "wrong-signer":
      return "The wallet is on another account or network. Switch it back.";
    case "no-account":
      return "This account is not on testnet yet. Add test money first.";
    case "not-enough-xlm":
      return "There is not enough test XLM for the network fee.";
    case "unreachable":
      return "Stellar did not answer. Nothing was sent. Try again.";
    case "not-accepted":
      return "Stellar did not accept this. Try again in a few seconds.";
    case "expired":
      return "The transaction expired. Try again, or check the device clock.";
    case "failed":
      return "The market changed. Review the numbers and try again.";
    case "unconfirmed":
      return "Not confirmed yet. Check it before you send another one.";
  }
}
