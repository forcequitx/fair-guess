/** The numbers are those of `Error` in the market contract. */
const CONTRACT_ERRORS = {
  1: "MarketNotFound",
  2: "PositionNotFound",
  10: "BackingOutOfRange",
  11: "ChancesInvalid",
  12: "DurationOutOfRange",
  13: "CloseNotOnPriceTime",
  14: "QuestionInvalid",
  15: "OpeningPriceUnavailable",
  16: "EdgesInvalid",
  20: "TradingEnded",
  21: "QuoteExpired",
  22: "OrderInvalid",
  23: "ForecastLimit",
  24: "TradeTooSmall",
  25: "CostAboveLimit",
  26: "NotEnoughShares",
  30: "NotClosed",
  31: "AlreadyFinished",
  32: "WrongKindOfMarket",
  33: "PriceMissing",
  34: "PriceFrozen",
  35: "CanBeSettled",
  36: "RangeNotFound",
  37: "FeedFailed",
  40: "NotFinished",
  41: "AlreadyPaid",
  42: "PositionsUnpaid",
} as const;

/** `TokenRefused` is an error of the USDC contract, mostly a balance that is too low. `TooMuchWork`
    comes from the network: the call would need more computing than one transaction may use. */
export type ContractError =
  (typeof CONTRACT_ERRORS)[keyof typeof CONTRACT_ERRORS] | "TokenRefused" | "TooMuchWork" | "Unknown";

/** Reads the error out of a simulation that the market contract itself refused. */
export function readContractError(message: string): ContractError {
  if (message.includes("Error(Budget, ExceededLimit)")) return "TooMuchWork";
  const code = Number(/Error\(Contract, #(\d+)\)/.exec(message)?.[1]);
  return CONTRACT_ERRORS[code as keyof typeof CONTRACT_ERRORS] ?? "Unknown";
}
