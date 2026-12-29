//! Reading the Reflector price feeds.

use soroban_sdk::{contractclient, contracttype, symbol_short, Address, Env, Map, Symbol, TryFromVal, Val};

use crate::errors::Error;
use crate::types::{Feed, Market, PriceSource, Settings};

/// Seconds between two prices of a feed. Each price is about the average of the interval before it.
pub const PRICE_INTERVAL: u64 = 300;
const MAX_OPENING_PRICE_AGE: u64 = 3 * PRICE_INTERVAL;

const MOST_PRICES: usize = 12;
const HALF_HOUR: u64 = 30 * 60;
const HOUR: u64 = 60 * 60;
const DAY: u64 = 24 * HOUR;
/// A price that has stood still for longer counts as frozen. The feeds keep their prices for less than
/// a day, so this leaves some hours to settle.
const LONGEST_STANDSTILL: u64 = 12 * HOUR;

/// One, squared, with the 14 decimals of the feeds.
const ONE_SQUARED: i128 = 10_000_000_000_000_000_000_000_000_000;

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Asset {
    Stellar(Address),
    Other(Symbol),
}

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PriceData {
    pub price: i128,
    pub timestamp: u64,
}

#[contractclient(name = "PriceFeedClient")]
#[allow(dead_code)]
pub trait PriceFeed {
    fn lastprice(env: Env, asset: Asset) -> Option<PriceData>;
    /// Gives a `PriceData`. As a map, an answer in another form can be refused without stopping this
    /// contract, whose markets would otherwise have no end.
    fn price(env: Env, asset: Asset, timestamp: u64) -> Option<Map<Symbol, Val>>;
}

fn client<'a>(env: &'a Env, settings: &Settings, feed: Feed) -> PriceFeedClient<'a> {
    let address = match feed {
        Feed::Currencies => &settings.currency_feed,
        Feed::Crypto => &settings.crypto_feed,
    };
    PriceFeedClient::new(env, address)
}

/// The latest rate, in the direction the market follows.
pub fn opening_rate(
    env: &Env,
    settings: &Settings,
    feed: Feed,
    asset: &Symbol,
    inverted: bool,
) -> Result<i128, Error> {
    let latest = client(env, settings, feed)
        .lastprice(&Asset::Other(asset.clone()))
        .ok_or(Error::OpeningPriceUnavailable)?;
    let age = env.ledger().timestamp().saturating_sub(latest.timestamp);
    if latest.price <= 0 || age > MAX_OPENING_PRICE_AGE {
        return Err(Error::OpeningPriceUnavailable);
    }
    Ok(rate(latest.price, inverted))
}

/// How many prices decide a market of this length.
fn prices_used(duration: u64) -> usize {
    match duration {
        0..HALF_HOUR => 1,
        HALF_HOUR..DAY => 3,
        _ => MOST_PRICES,
    }
}

/// The time before the close in which the prices that decide the market come about.
pub fn deciding_time(duration: u64) -> u64 {
    prices_used(duration) as u64 * PRICE_INTERVAL
}

/// The middle value of the prices at the close and at each interval before it, in the direction the
/// market follows. Each price is read by its exact time, so the result does not depend on who asks
/// or when.
///
/// Prices that are all the same count only if the feed moved after trading ended. Otherwise everyone
/// could have known the result while they traded.
pub fn closing_rate(
    env: &Env,
    settings: &Settings,
    source: &PriceSource,
    market: &Market,
) -> Result<i128, Error> {
    let feed = client(env, settings, source.feed);
    let asset = Asset::Other(source.asset.clone());
    let mut all = [0i128; MOST_PRICES];
    let prices = &mut all[..prices_used(market.closes_at - market.opened_at)];
    for (i, price) in prices.iter_mut().enumerate() {
        *price = price_at(env, &feed, &asset, market.closes_at - i as u64 * PRICE_INTERVAL)?;
    }
    if prices.iter().all(|price| *price == prices[0]) {
        let without_trades = (market.closes_at - market.trading_ends_at).min(LONGEST_STANDSTILL);
        let earlier = market.closes_at - without_trades / PRICE_INTERVAL * PRICE_INTERVAL;
        if price_at(env, &feed, &asset, earlier)? == prices[0] {
            return Err(Error::PriceFrozen);
        }
    }
    prices.sort_unstable();
    let half = prices.len() / 2;
    let middle = if prices.len() % 2 == 1 {
        prices[half]
    } else {
        prices[half - 1] + (prices[half] - prices[half - 1]) / 2
    };
    Ok(rate(middle, source.inverted))
}

/// The price that the feed published for exactly this time.
fn price_at(env: &Env, feed: &PriceFeedClient, asset: &Asset, time: u64) -> Result<i128, Error> {
    let Ok(Ok(answer)) = feed.try_price(asset, &time) else { return Err(Error::FeedFailed) };
    let data = answer.ok_or(Error::PriceMissing)?;
    let price: i128 = field(env, &data, symbol_short!("price"))?;
    let timestamp: u64 = field(env, &data, symbol_short!("timestamp"))?;
    if timestamp != time || price <= 0 {
        return Err(Error::PriceMissing);
    }
    Ok(price)
}

fn field<T: TryFromVal<Env, Val>>(env: &Env, data: &Map<Symbol, Val>, name: Symbol) -> Result<T, Error> {
    let value = data.get(name).ok_or(Error::FeedFailed)?;
    T::try_from_val(env, &value).map_err(|_| Error::FeedFailed)
}

/// The number of the range that holds `rate`, for a market with `count` ranges.
pub fn range_of(source: &PriceSource, rate: i128, count: u32) -> u32 {
    if rate < source.first_edge {
        return 0;
    }
    let steps = (rate - source.first_edge) / source.step;
    (steps + 1).min(count as i128 - 1) as u32
}

fn rate(price: i128, inverted: bool) -> i128 {
    if inverted {
        ONE_SQUARED / price
    } else {
        price
    }
}
