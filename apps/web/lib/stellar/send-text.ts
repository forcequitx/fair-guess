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

const REFUSAL_TEXT: Partial<Record<ContractError, string>> = {
  TradingEnded: "Trading has closed for this market.",
  QuoteExpired:
    "The quote expired. Review the updated numbers and try again. If this repeats, the clock of this device may be wrong.",
  CostAboveLimit:
    "The price moved further than this order allows. Review the updated numbers and try again. An order for all of your cash leaves no room for that, so enter a little less.",
  ForecastLimit: "This order would make one of the ranges almost impossible. Enter a smaller amount.",
  TradeTooSmall: "This order is below the $0.10 minimum.",
  NotEnoughShares: "The wallet does not hold that many of these shares.",
  TooMuchWork: "This order has too many parts for one transaction. Choose fewer separate ranges.",
  TokenRefused:
    "The wallet does not hold enough test USDC for this, or it does not accept test USDC yet. Add test money and try again.",
  BackingOutOfRange: "The pool must be between $100 and $100,000.",
  DurationOutOfRange:
    "The result must come between 8 minutes and 90 days from now. Try again. If this repeats, the clock of this device may be wrong.",
  CloseNotOnPriceTime: "The result must come at a full five minutes, such as 17:05.",
  OpeningPriceUnavailable: "Reflector has no recent price for this asset. Try again in a few minutes.",
  NotClosed: "This market has not closed yet.",
  AlreadyFinished: "This market already has its result.",
  PriceMissing: "The closing prices have not arrived yet. Try again in a minute.",
  PriceFrozen: "The price did not move, so this market can only be refunded.",
  CanBeSettled: "A valid price is available, so this market cannot be refunded.",
  NotFinished: "This market has no result yet.",
  AlreadyPaid: "This payout has already been collected.",
  PositionsUnpaid: "Some positions of this market are not paid yet. The pool can be collected after them.",
};

export function refusalText(reason: ContractError): string {
  return REFUSAL_TEXT[reason] ?? "The contract did not accept this. Reload the page and try again.";
}

export function problemText(problem: Problem): string {
  switch (problem.kind) {
    case "refused":
      return refusalText(problem.reason);
    case "declined":
      return "The transaction was not signed. Nothing was sent.";
    case "no-signature":
      return "No signature arrived from the wallet. Nothing was sent. Allow pop-up windows for this site if the wallet opens in one, and try again.";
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
    case "not-accepted":
      return "Stellar did not accept the transaction, for example because another one of this wallet is still on its way. Nothing changed. Try again in a few seconds.";
    case "expired":
      return "The transaction expired before it was accepted. Nothing changed. Try again. If this repeats, the clock of this device may be wrong.";
    case "failed":
      return "Something changed on Stellar before the transaction arrived. Review the numbers and try again.";
    case "unconfirmed":
      return "Stellar has not confirmed the transaction yet. Check its status before sending another one.";
  }
}
