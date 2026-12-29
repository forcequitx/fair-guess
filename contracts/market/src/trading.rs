//! What a trade costs and what a position pays.

use soroban_sdk::{Env, Vec};

use crate::errors::Error;
use crate::pool::{Pool, MAX_RANGES};
use crate::price_feed::deciding_time;
use crate::types::{Market, Order, Position, PositionStatus, Quote, Source, Status, UNITS_PER_ONE};

/// The fee is 1/100 of the value of the shares bought and sold.
const FEE_DIVISOR: i128 = 100;
const MIN_TRADE: i128 = UNITS_PER_ONE / 10;

/// Trading stops for the last quarter of a market.
const CLOSED_PART: u64 = 4;
/// The rest of the depth at the end of trading lets everyone sell until then.
const LAST_DEPTH_DIVISOR: i128 = 10;

pub struct Trade {
    pub chances: Vec<u64>,
    pub volume: i128,
    pub position: Position,
    pub quote: Quote,
}

/// How long before the close trading stops. In a price market nobody can trade while the prices that
/// decide the result come about, or they would already know a part of the answer.
pub fn closed_time(source: &Source, duration: u64) -> u64 {
    let last_part = duration / CLOSED_PART;
    match source {
        Source::Price(_) => last_part.max(deciding_time(duration)),
        Source::Event(_) => last_part,
    }
}

/// The orders are filled one after another.
pub fn prepare(
    env: &Env,
    market: &Market,
    existing: Option<Position>,
    orders: &Vec<Order>,
) -> Result<Trade, Error> {
    let now = env.ledger().timestamp();
    if market.status != Status::Open || now >= market.trading_ends_at {
        return Err(Error::TradingEnded);
    }
    if orders.len() as usize > MAX_RANGES {
        return Err(Error::OrderInvalid);
    }
    let count = market.chances.len() as usize;
    let mut shares = [0i128; MAX_RANGES];
    let mut spent = 0;
    if let Some(position) = &existing {
        for (own, saved) in shares.iter_mut().zip(position.shares.iter()) {
            *own = saved;
        }
        spent = position.cost;
    }

    let mut pool = Pool::load(&market.chances, depth_at(market, now));
    let (mut value, mut volume) = (0, 0);
    for order in orders.iter() {
        let order_value = pool.fill(&order)?;
        value += order_value;
        volume += order_value.abs();
        for own in &mut shares[order.first as usize..=order.last as usize] {
            *own += order.shares;
            if *own < 0 {
                return Err(Error::NotEnoughShares);
            }
        }
    }
    if volume < MIN_TRADE {
        return Err(Error::TradeTooSmall);
    }

    let fee = (volume + FEE_DIVISOR - 1) / FEE_DIVISOR;
    let cost = value + fee;
    let position = Position {
        shares: Vec::from_iter(env, shares[..count].iter().copied()),
        cost: spent + cost,
        payout: 0,
        status: PositionStatus::Open,
    };
    let payment = position.cost.max(0) - spent.max(0);
    Ok(Trade { chances: pool.save(env), volume, position, quote: Quote { fee, cost, payment } })
}

/// The shares of the winning range, and the profit of earlier sales.
pub fn payout(position: &Position, result: u32) -> i128 {
    position.shares.get(result).unwrap_or(0) + (-position.cost).max(0)
}

/// All the trader's own money that is still in the market, fees included.
pub fn refund(position: &Position) -> i128 {
    position.cost.max(0)
}

/// Falls in a straight line from the opening depth to a tenth of it at the end of trading, because late
/// traders know more about the result.
fn depth_at(market: &Market, now: u64) -> i128 {
    let left = (market.trading_ends_at - now) as i128;
    let duration = (market.trading_ends_at - market.opened_at) as i128;
    let last = market.opening_depth / LAST_DEPTH_DIVISOR;
    last + (market.opening_depth - last) * left / duration
}
