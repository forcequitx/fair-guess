use soroban_sdk::{contracttype, Address, String, Symbol, Vec};

/// Money, shares and rounded chances are integers with seven decimals, like USDC on Stellar.
pub const UNITS_PER_ONE: i128 = 10_000_000;

#[contracttype]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum Feed {
    Currencies = 0,
    Crypto = 1,
}

/// What a new price market follows. The rates are explained in `PriceSource`.
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PriceTerms {
    pub feed: Feed,
    pub asset: Symbol,
    pub inverted: bool,
    pub first_edge: i128,
    pub step: i128,
    /// One for each range. The opening chances are in proportion to them.
    pub weights: Vec<u32>,
    pub backing: i128,
    /// A time at which the feed publishes a price.
    pub closes_at: u64,
}

/// Rates have 14 decimals, like the prices of the feeds.
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PriceSource {
    pub feed: Feed,
    pub asset: Symbol,
    /// The feeds give dollars per unit. When this is true, the market follows units per dollar.
    pub inverted: bool,
    pub opening_rate: i128,
    /// The first range is everything below this rate, which is a multiple of `step`.
    pub first_edge: i128,
    /// The ranges between the first and the last are this wide. Each includes its lower edge, and the
    /// last one has no upper edge.
    pub step: i128,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct EventSource {
    pub title: String,
    /// The last part of the address of the question's page on Polymarket.
    pub page: String,
    /// What the numbers count, such as "posts".
    pub unit: String,
    /// The ranges in rising order, as Polymarket names them, such as "340-359".
    pub labels: Vec<String>,
}

/// Where the result of a market comes from. It never changes after the market opens.
/// Contract types cannot hold a `Box`, which is what the lint suggests.
#[allow(clippy::large_enum_variant)]
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Source {
    Price(PriceSource),
    Event(EventSource),
}

#[contracttype]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum Status {
    Open = 0,
    Settled = 1,
    Refunded = 2,
}

/// Times are Unix seconds.
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Market {
    pub creator: Address,
    /// One for each range, as a part of 2^62. Together they are exactly 2^62.
    pub chances: Vec<u64>,
    pub backing: i128,
    /// It falls in a straight line to a tenth at the end of trading. See `Pool`.
    pub opening_depth: i128,
    pub opened_at: u64,
    pub trading_ends_at: u64,
    pub closes_at: u64,
    /// The backing and all money that traders have in the market.
    pub vault: i128,
    /// The value of all shares bought and sold, without fees.
    pub volume: i128,
    pub trades: u32,
    pub traders: u32,
    pub unpaid_positions: u32,
    pub status: Status,
    /// The winning range, counted from zero. It means nothing until the market is settled.
    pub result: u32,
    /// The rate that decided a settled price market. Zero otherwise.
    pub closing_rate: i128,
}

/// Buys shares of every range from `first` to `last`, or sells them when `shares` is negative.
/// Ranges are counted from zero.
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Order {
    pub first: u32,
    pub last: u32,
    pub shares: i128,
}

#[contracttype]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum PositionStatus {
    Open = 0,
    Paid = 1,
    /// The payment failed. The money waits in the contract until `claim` succeeds.
    Waiting = 2,
}

/// Everything one trader holds in one market.
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Position {
    /// One number for each range. A share pays one dollar if its range wins.
    pub shares: Vec<i128>,
    /// What the trader spent, fees included, less what sales returned. Below zero it is a profit that
    /// is paid with the result.
    pub cost: i128,
    pub payout: i128,
    pub status: PositionStatus,
}

/// What a trade would do, worked out the same way as the trade itself.
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Quote {
    pub fee: i128,
    /// The price of the shares and the fee. Negative when the trade sells more than it buys.
    pub cost: i128,
    /// What leaves the trader's account now. Negative when money comes back.
    pub payment: i128,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Forecast {
    /// The chance of each range, with seven decimals.
    pub chances: Vec<u32>,
    /// Where the ranges of a price market lie, see `PriceSource`. Both are zero in an event market, whose
    /// ranges have names instead.
    pub first_edge: i128,
    pub step: i128,
    pub inverted: bool,
    pub closes_at: u64,
    pub status: Status,
    pub result: u32,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Settings {
    pub usdc: Address,
    pub currency_feed: Address,
    pub crypto_feed: Address,
    /// Opens event markets and posts their results. It has no power over price markets.
    pub resolver: Address,
}
