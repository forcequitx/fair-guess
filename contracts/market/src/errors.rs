use soroban_sdk::contracterror;

#[contracterror]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum Error {
    MarketNotFound = 1,
    PositionNotFound = 2,

    BackingOutOfRange = 10,
    ChancesInvalid = 11,
    DurationOutOfRange = 12,
    CloseNotOnPriceTime = 13,
    QuestionInvalid = 14,
    OpeningPriceUnavailable = 15,
    EdgesInvalid = 16,

    TradingEnded = 20,
    QuoteExpired = 21,
    OrderInvalid = 22,
    /// The trade would push a range below the lowest chance the pool can price.
    ForecastLimit = 23,
    TradeTooSmall = 24,
    CostAboveLimit = 25,
    NotEnoughShares = 26,

    NotClosed = 30,
    AlreadyFinished = 31,
    WrongKindOfMarket = 32,
    PriceMissing = 33,
    PriceFrozen = 34,
    CanBeSettled = 35,
    RangeNotFound = 36,
    /// The contract of the price feed stopped with an error or answered in another form.
    FeedFailed = 37,

    NotFinished = 40,
    AlreadyPaid = 41,
    PositionsUnpaid = 42,
}
