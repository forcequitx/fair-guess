//! Fair Guess: markets where one pool prices a whole forecast.
//!
//! `pool.rs` works out the prices, `trading.rs` the trades and payouts, and `price_feed.rs` the results.
#![no_std]

#[cfg(test)]
extern crate std;

mod errors;
mod events;
mod fixed;
mod pool;
mod price_feed;
mod storage;
mod trading;
mod types;

#[cfg(test)]
mod tests;

use soroban_sdk::{contract, contractimpl, token, Address, Env, String, Vec};

pub use errors::Error;
use pool::Pool;
pub use types::*;

const MIN_BACKING: i128 = 100 * UNITS_PER_ONE;
/// The rounding of the maths is checked for pools up to this size.
const MAX_BACKING: i128 = 100_000 * UNITS_PER_ONE;

/// Leaves a price market at least three minutes to trade before its closing price comes about.
const MIN_DURATION: u64 = 8 * 60;
const MAX_DURATION: u64 = 90 * DAY;
const DAY: u64 = 24 * 60 * 60;

/// The edges of the ranges have at most seven decimals, and rates have 14.
const EDGE_UNIT: i128 = 10_000_000;
/// The last edge can be this many times the opening rate.
const HIGHEST_EDGE: i128 = 10;

const MAX_TEXT_LENGTH: u32 = 200;
const MAX_LABEL_LENGTH: u32 = 40;

/// How long a missing price may still arrive before anyone can refund the market.
const MISSING_PRICE_WAIT: u64 = 60 * 60;
/// How long a feed that fails has to work again before anyone can refund the market.
const FAILED_FEED_WAIT: u64 = 7 * DAY;
/// How long the resolver has to post a result before anyone can refund the market.
const MISSING_RESULT_WAIT: u64 = 21 * DAY;

const MAX_TRADERS_PER_PAGE: u32 = 100;

#[contract]
pub struct FairGuess;

#[contractimpl]
impl FairGuess {
    pub fn __constructor(
        env: Env,
        usdc: Address,
        currency_feed: Address,
        crypto_feed: Address,
        resolver: Address,
    ) {
        storage::set_settings(&env, &Settings { usdc, currency_feed, crypto_feed, resolver });
    }

    /// Opens markets on Reflector prices and returns their numbers. All of them open or none does. The
    /// creator supplies the pools and gets back what is left of each.
    pub fn create_price_markets(
        env: Env,
        creator: Address,
        terms: Vec<PriceTerms>,
    ) -> Result<Vec<u32>, Error> {
        creator.require_auth();
        let settings = storage::settings(&env);
        let mut opened = Vec::new(&env);
        let mut backing = 0;
        for market in terms.iter() {
            let PriceTerms { feed, asset, inverted, first_edge, step, .. } = market;
            if !market.closes_at.is_multiple_of(price_feed::PRICE_INTERVAL) {
                return Err(Error::CloseNotOnPriceTime);
            }
            let opening_rate = price_feed::opening_rate(&env, &settings, feed, &asset, inverted)?;
            if !are_edges_valid(first_edge, step, market.weights.len(), opening_rate) {
                return Err(Error::EdgesInvalid);
            }
            let source = Source::Price(PriceSource { feed, asset, inverted, opening_rate, first_edge, step });
            let id = open_market(&env, &creator, source, &market.weights, market.backing, market.closes_at)?;
            opened.push_back(id);
            backing += market.backing;
        }
        usdc(&env).transfer(&creator, env.current_contract_address(), &backing);
        Ok(opened)
    }

    /// Opens a market on a Polymarket question. Only the resolver can, and it supplies the pool.
    pub fn create_event_market(
        env: Env,
        question: EventSource,
        weights: Vec<u32>,
        backing: i128,
        closes_at: u64,
    ) -> Result<u32, Error> {
        let resolver = storage::settings(&env).resolver;
        resolver.require_auth();
        if !is_question_valid(&question) || question.labels.len() != weights.len() {
            return Err(Error::QuestionInvalid);
        }
        let id = open_market(&env, &resolver, Source::Event(question), &weights, backing, closes_at)?;
        usdc(&env).transfer(&resolver, env.current_contract_address(), &backing);
        Ok(id)
    }

    /// Buys and sells shares. The orders all succeed or all fail.
    ///
    /// `max_cost` limits the price of the shares and the fee together, and the account must hold that
    /// much for a moment. A negative limit asks for shares worth at least that much to be sold.
    ///
    /// A sale first returns the trader's own money. What it earns above that is paid with the result,
    /// so that a refund can always return to everyone exactly what they put in.
    pub fn trade(
        env: Env,
        market_id: u32,
        trader: Address,
        orders: Vec<Order>,
        max_cost: i128,
        expires_at: u64,
    ) -> Result<Quote, Error> {
        trader.require_auth();
        let mut market = storage::market(&env, market_id)?;
        if env.ledger().timestamp() > expires_at {
            return Err(Error::QuoteExpired);
        }
        let existing = storage::position(&env, market_id, &trader);
        let is_new = existing.is_none();
        let trade = trading::prepare(&env, &market, existing, &orders)?;
        let quote = trade.quote;
        if quote.cost > max_cost {
            return Err(Error::CostAboveLimit);
        }

        if is_new {
            storage::save_trader(&env, market_id, market.traders, &trader, market.closes_at);
            market.traders += 1;
            market.unpaid_positions += 1;
        }
        market.chances = trade.chances;
        market.trades += 1;
        market.vault += quote.payment;
        market.volume += trade.volume;
        storage::save_position(&env, market_id, &trader, &trade.position, market.closes_at);
        storage::save_market(&env, market_id, &market);

        let usdc = usdc(&env);
        let contract = env.current_contract_address();
        // The price changes every second, but the trader's signature covers one exact transfer.
        // So the signed limit is collected first, and what is above the price goes straight back.
        let collected = max_cost.max(0);
        if collected > 0 {
            usdc.transfer(&trader, &contract, &collected);
        }
        if collected > quote.payment {
            usdc.transfer(&contract, &trader, &(collected - quote.payment));
        }
        events::Traded {
            market_id,
            trader,
            number: market.trades,
            orders,
            chances: pool::rounded(&env, &market.chances),
            volume: trade.volume,
            fee: quote.fee,
            cost: quote.cost,
            payment: quote.payment,
        }
        .publish(&env);
        Ok(quote)
    }

    /// Settles a price market from the feed and returns the winning range. Anyone can, and the result
    /// is always the same.
    pub fn settle(env: Env, market_id: u32) -> Result<u32, Error> {
        settle_price(&env, market_id)
    }

    /// Settles several price markets like `settle`. A market that cannot be settled yet gives `None`
    /// and does not hold up the others.
    pub fn settle_many(env: Env, market_ids: Vec<u32>) -> Vec<Option<u32>> {
        Vec::from_iter(&env, market_ids.iter().map(|id| settle_price(&env, id).ok()))
    }

    /// Settles an event market. Only the resolver can, and only with one of the saved ranges.
    pub fn settle_event(env: Env, market_id: u32, result: u32) -> Result<(), Error> {
        storage::settings(&env).resolver.require_auth();
        let mut market = closed_market(&env, market_id)?;
        let Source::Event(_) = storage::source(&env, market_id)? else {
            return Err(Error::WrongKindOfMarket);
        };
        if result >= market.chances.len() {
            return Err(Error::RangeNotFound);
        }
        market.result = result;
        events::EventSettled { market_id, result }.publish(&env);
        finish(&env, market_id, market, Status::Settled);
        Ok(())
    }

    /// Gives everyone back what they put in, fees included, when a market has no fair result.
    ///
    /// Price markets: a price is still missing an hour after the close, the price stood still since
    /// trading ended, or the feed still fails 7 days after the close.
    /// Event markets: the resolver decides after the close, and after 21 days anyone can.
    pub fn void(env: Env, market_id: u32) -> Result<(), Error> {
        refund_market(&env, market_id)
    }

    /// Refunds several markets like `void`, and says for each whether it was refunded. An event market
    /// that still needs the signature of the resolver stops the whole call.
    pub fn void_many(env: Env, market_ids: Vec<u32>) -> Vec<bool> {
        Vec::from_iter(&env, market_ids.iter().map(|id| refund_market(&env, id).is_ok()))
    }

    /// Pays a position to its trader, whoever calls this. If the trader cannot receive USDC, the money
    /// waits in the contract and this can be called again.
    pub fn claim(env: Env, market_id: u32, trader: Address) -> Result<i128, Error> {
        pay_position(&env, market_id, trader)
    }

    /// Pays several positions of a market like `claim`. One that cannot be paid now gives `None` and
    /// does not hold up the others.
    pub fn claim_many(env: Env, market_id: u32, traders: Vec<Address>) -> Vec<Option<i128>> {
        Vec::from_iter(&env, traders.iter().map(|trader| pay_position(&env, market_id, trader).ok()))
    }

    /// Pays the rest of the pool to the creator, whoever calls this. It works only after every
    /// position is paid, because until then the pool may still owe money. A market without any position
    /// pays its pool back as soon as it is settled or refunded.
    pub fn withdraw_pool(env: Env, market_id: u32) -> Result<i128, Error> {
        let mut market = storage::market(&env, market_id)?;
        if market.status == Status::Open {
            return Err(Error::NotFinished);
        }
        if market.unpaid_positions > 0 {
            return Err(Error::PositionsUnpaid);
        }
        let amount = market.vault;
        if amount == 0 {
            return Err(Error::AlreadyPaid);
        }
        market.vault = 0;
        storage::save_market(&env, market_id, &market);
        usdc(&env).transfer(&env.current_contract_address(), &market.creator, &amount);
        events::PoolWithdrawn { market_id, creator: market.creator, amount }.publish(&env);
        Ok(amount)
    }

    /// What `trade` would charge right now. Leave `trader` out to see the price for a newcomer.
    pub fn quote(
        env: Env,
        market_id: u32,
        trader: Option<Address>,
        orders: Vec<Order>,
    ) -> Result<Quote, Error> {
        let market = storage::market(&env, market_id)?;
        let existing = trader.and_then(|trader| storage::position(&env, market_id, &trader));
        Ok(trading::prepare(&env, &market, existing, &orders)?.quote)
    }

    /// The chance of every range, for other contracts to read.
    pub fn forecast(env: Env, market_id: u32) -> Result<Forecast, Error> {
        let market = storage::market(&env, market_id)?;
        let (first_edge, step, inverted) = match storage::source(&env, market_id)? {
            Source::Price(source) => (source.first_edge, source.step, source.inverted),
            Source::Event(_) => (0, 0, false),
        };
        Ok(Forecast {
            chances: pool::rounded(&env, &market.chances),
            first_edge,
            step,
            inverted,
            closes_at: market.closes_at,
            status: market.status,
            result: market.result,
        })
    }

    pub fn market(env: Env, market_id: u32) -> Result<Market, Error> {
        storage::market(&env, market_id)
    }

    pub fn source(env: Env, market_id: u32) -> Result<Source, Error> {
        storage::source(&env, market_id)
    }

    /// Markets are numbered from 1 to this.
    pub fn market_count(env: Env) -> u32 {
        storage::market_count(&env)
    }

    pub fn position(env: Env, market_id: u32, trader: Address) -> Option<Position> {
        storage::position(&env, market_id, &trader)
    }

    /// The traders of a market in the order they joined, at most 100 at a time.
    pub fn traders(env: Env, market_id: u32, start: u32, limit: u32) -> Vec<Address> {
        let mut found = Vec::new(&env);
        for number in start..start.saturating_add(limit.min(MAX_TRADERS_PER_PAGE)) {
            match storage::trader(&env, market_id, number) {
                Some(trader) => found.push_back(trader),
                None => break,
            }
        }
        found
    }

    pub fn settings(env: Env) -> Settings {
        storage::settings(&env)
    }
}

fn usdc(env: &Env) -> token::Client<'_> {
    token::Client::new(env, &storage::settings(env).usdc)
}

fn is_question_valid(question: &EventSource) -> bool {
    let has_length = |text: &String, longest: u32| (1..=longest).contains(&text.len());
    question.labels.iter().all(|label| has_length(&label, MAX_LABEL_LENGTH))
        && has_length(&question.title, MAX_TEXT_LENGTH)
        && has_length(&question.page, MAX_TEXT_LENGTH)
        && has_length(&question.unit, MAX_LABEL_LENGTH)
}

/// The ranges start at a multiple of their width, so that their edges are round numbers that every program
/// shows without rounding.
fn are_edges_valid(first_edge: i128, step: i128, ranges: u32, opening_rate: i128) -> bool {
    if first_edge <= 0 || step <= 0 || step % EDGE_UNIT != 0 || first_edge % step != 0 {
        return false;
    }
    let last_edge = step.saturating_mul(ranges.saturating_sub(2).into()).saturating_add(first_edge);
    last_edge <= opening_rate.saturating_mul(HIGHEST_EDGE)
}

/// Saves a new market. The caller of this function collects its backing.
fn open_market(
    env: &Env,
    creator: &Address,
    source: Source,
    weights: &Vec<u32>,
    backing: i128,
    closes_at: u64,
) -> Result<u32, Error> {
    if !(MIN_BACKING..=MAX_BACKING).contains(&backing) {
        return Err(Error::BackingOutOfRange);
    }
    let pool = Pool::open(weights, backing)?;
    let opened_at = env.ledger().timestamp();
    let duration = closes_at.saturating_sub(opened_at);
    if !(MIN_DURATION..=MAX_DURATION).contains(&duration) {
        return Err(Error::DurationOutOfRange);
    }
    let market = Market {
        creator: creator.clone(),
        chances: pool.save(env),
        backing,
        opening_depth: pool.depth(),
        opened_at,
        trading_ends_at: closes_at - trading::closed_time(&source, duration),
        closes_at,
        vault: backing,
        volume: 0,
        trades: 0,
        traders: 0,
        unpaid_positions: 0,
        status: Status::Open,
        result: 0,
        closing_rate: 0,
    };
    let id = storage::add_market(env, &market, &source);
    events::MarketOpened { market_id: id, market, source }.publish(env);
    Ok(id)
}

fn closed_market(env: &Env, market_id: u32) -> Result<Market, Error> {
    let market = storage::market(env, market_id)?;
    if market.status != Status::Open {
        return Err(Error::AlreadyFinished);
    }
    if env.ledger().timestamp() < market.closes_at {
        return Err(Error::NotClosed);
    }
    Ok(market)
}

fn closing_rate(env: &Env, market: &Market, source: &PriceSource) -> Result<i128, Error> {
    price_feed::closing_rate(env, &storage::settings(env), source, market)
}

/// Every check comes before the first change, so `settle_many` can go on after an error.
fn settle_price(env: &Env, market_id: u32) -> Result<u32, Error> {
    let mut market = closed_market(env, market_id)?;
    let Source::Price(source) = storage::source(env, market_id)? else {
        return Err(Error::WrongKindOfMarket);
    };
    let rate = closing_rate(env, &market, &source)?;
    let result = price_feed::range_of(&source, rate, market.chances.len());
    market.closing_rate = rate;
    market.result = result;
    events::PriceSettled { market_id, rate, result }.publish(env);
    finish(env, market_id, market, Status::Settled);
    Ok(result)
}

/// Every check comes before the first change, so `void_many` can go on after an error.
fn refund_market(env: &Env, market_id: u32) -> Result<(), Error> {
    let market = closed_market(env, market_id)?;
    let waited = env.ledger().timestamp() - market.closes_at;
    match storage::source(env, market_id)? {
        Source::Price(source) => match closing_rate(env, &market, &source) {
            Ok(_) => return Err(Error::CanBeSettled),
            Err(Error::PriceMissing) if waited < MISSING_PRICE_WAIT => return Err(Error::PriceMissing),
            Err(Error::FeedFailed) if waited < FAILED_FEED_WAIT => return Err(Error::FeedFailed),
            Err(_) => {}
        },
        Source::Event(_) => {
            if waited < MISSING_RESULT_WAIT {
                storage::settings(env).resolver.require_auth();
            }
        }
    }
    events::Refunded { market_id }.publish(env);
    finish(env, market_id, market, Status::Refunded);
    Ok(())
}

/// Every check comes before the first change, so `claim_many` can go on after an error.
fn pay_position(env: &Env, market_id: u32, trader: Address) -> Result<i128, Error> {
    let mut market = storage::market(env, market_id)?;
    let mut position = storage::position(env, market_id, &trader).ok_or(Error::PositionNotFound)?;
    if position.status == PositionStatus::Paid {
        return Err(Error::AlreadyPaid);
    }
    if position.status == PositionStatus::Open {
        position.payout = match market.status {
            Status::Open => return Err(Error::NotFinished),
            Status::Settled => trading::payout(&position, market.result),
            Status::Refunded => trading::refund(&position),
        };
        market.vault -= position.payout;
        market.unpaid_positions -= 1;
        storage::save_market(env, market_id, &market);
    }

    let amount = position.payout;
    let contract = env.current_contract_address();
    let delivered = amount == 0 || matches!(usdc(env).try_transfer(&contract, &trader, &amount), Ok(Ok(())));
    position.status = if delivered { PositionStatus::Paid } else { PositionStatus::Waiting };
    storage::save_position(env, market_id, &trader, &position, market.closes_at);
    events::Claimed { market_id, trader, amount, delivered }.publish(env);
    Ok(amount)
}

/// Saves the end of a market. Without positions the pool owes nothing, so it returns at once. If the
/// creator cannot receive USDC, it stays until `withdraw_pool` succeeds.
fn finish(env: &Env, market_id: u32, mut market: Market, status: Status) {
    market.status = status;
    let amount = market.vault;
    let is_returned = market.unpaid_positions == 0
        && matches!(
            usdc(env).try_transfer(&env.current_contract_address(), &market.creator, &amount),
            Ok(Ok(()))
        );
    if is_returned {
        market.vault = 0;
    }
    storage::save_market(env, market_id, &market);
    if is_returned {
        events::PoolWithdrawn { market_id, creator: market.creator, amount }.publish(env);
    }
}
