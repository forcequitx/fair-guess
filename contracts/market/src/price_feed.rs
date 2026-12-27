//! Reading the Reflector price feeds.

use soroban_sdk::{contractclient, contracttype, Address, Env, Symbol};

use crate::errors::Error;
use crate::types::{Feed, PriceSource, Settings};

/// Seconds between two prices of a feed. Each price is about the average of the interval before it.
pub const PRICE_INTERVAL: u64 = 300;
const MAX_OPENING_PRICE_AGE: u64 = 3 * PRICE_INTERVAL;

const MOST_PRICES: usize = 12;
/// A single price cannot show that a feed stands still, so it is compared with the one before.
const FEWEST_PRICES_READ: usize = 2;
const HALF_HOUR: u64 = 30 * 60;
const DAY: u64 = 24 * 60 * 60;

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
    fn price(env: Env, asset: Asset, timestamp: u64) -> Option<PriceData>;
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
pub fn closing_rate(
    env: &Env,
    settings: &Settings,
    source: &PriceSource,
    closes_at: u64,
    duration: u64,
) -> Result<i128, Error> {
    let feed = client(env, settings, source.feed);
    let asset = Asset::Other(source.asset.clone());
    let used = prices_used(duration);
    let mut all = [0i128; MOST_PRICES];
    let read = &mut all[..used.max(FEWEST_PRICES_READ)];
    for (i, slot) in read.iter_mut().enumerate() {
        let time = closes_at - i as u64 * PRICE_INTERVAL;
        *slot = feed
            .price(&asset, &time)
            .filter(|found| found.timestamp == time && found.price > 0)
            .ok_or(Error::PriceMissing)?
            .price;
    }
    if read.iter().all(|price| *price == read[0]) {
        return Err(Error::PriceFrozen);
    }
    let prices = &mut read[..used];
    prices.sort_unstable();
    let half = prices.len() / 2;
    let middle = if prices.len() % 2 == 1 {
        prices[half]
    } else {
        prices[half - 1] + (prices[half] - prices[half - 1]) / 2
    };
    Ok(rate(middle, source.inverted))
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
