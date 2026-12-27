use soroban_sdk::{contractevent, Address, Vec};

use crate::types::{Market, Order, Source};

#[contractevent]
pub struct MarketOpened {
    #[topic]
    pub market_id: u32,
    pub market: Market,
    pub source: Source,
}

#[contractevent]
pub struct Traded {
    #[topic]
    pub market_id: u32,
    #[topic]
    pub trader: Address,
    /// 1 for the first trade of the market.
    pub number: u32,
    pub orders: Vec<Order>,
    /// The chance of each range after the trade, with seven decimals.
    pub chances: Vec<u32>,
    pub volume: i128,
    pub fee: i128,
    pub cost: i128,
    pub payment: i128,
}

#[contractevent]
pub struct PriceSettled {
    #[topic]
    pub market_id: u32,
    pub rate: i128,
    pub result: u32,
}

#[contractevent]
pub struct EventSettled {
    #[topic]
    pub market_id: u32,
    pub result: u32,
}

#[contractevent]
pub struct Refunded {
    #[topic]
    pub market_id: u32,
}

#[contractevent]
pub struct Claimed {
    #[topic]
    pub market_id: u32,
    #[topic]
    pub trader: Address,
    pub amount: i128,
    /// False when the payment failed and the money waits in the contract.
    pub delivered: bool,
}

#[contractevent]
pub struct PoolWithdrawn {
    #[topic]
    pub market_id: u32,
    pub creator: Address,
    pub amount: i128,
}
