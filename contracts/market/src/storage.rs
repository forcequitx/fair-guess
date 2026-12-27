use soroban_sdk::{contracttype, Address, Env, IntoVal, Val};

use crate::errors::Error;
use crate::types::{Market, Position, Settings, Source};

/// Records stay readable this long after a market closes. After that the network archives them, and
/// anyone can restore them.
const KEEP_AFTER_CLOSE: u64 = 30 * 24 * 60 * 60;
/// The shortest time the network aims for between ledgers, in seconds.
const LEDGER_SECONDS: u64 = 5;
const LEDGERS_PER_DAY: u32 = 17_280;

#[contracttype]
enum Key {
    Settings,
    MarketCount,
    Market(u32),
    /// Apart from the market, because every trade writes the market again.
    Source(u32),
    Position(u32, Address),
    /// The traders of a market, numbered from zero, so that anyone can find and pay every position.
    Trader(u32, u32),
}

pub fn set_settings(env: &Env, settings: &Settings) {
    env.storage().instance().set(&Key::Settings, settings);
}

/// The constructor always writes the settings, so they are never missing.
pub fn settings(env: &Env) -> Settings {
    env.storage().instance().get(&Key::Settings).unwrap()
}

pub fn market_count(env: &Env) -> u32 {
    env.storage().instance().get(&Key::MarketCount).unwrap_or(0)
}

/// Markets are numbered from 1.
pub fn add_market(env: &Env, market: &Market, source: &Source) -> u32 {
    let id = market_count(env) + 1;
    env.storage().instance().set(&Key::MarketCount, &id);
    save_market(env, id, market);
    let key = Key::Source(id);
    env.storage().persistent().set(&key, source);
    keep(env, &key, market.closes_at);
    id
}

pub fn source(env: &Env, id: u32) -> Result<Source, Error> {
    env.storage().persistent().get(&Key::Source(id)).ok_or(Error::MarketNotFound)
}

pub fn market(env: &Env, id: u32) -> Result<Market, Error> {
    env.storage().persistent().get(&Key::Market(id)).ok_or(Error::MarketNotFound)
}

pub fn save_market(env: &Env, id: u32, market: &Market) {
    let key = Key::Market(id);
    env.storage().persistent().set(&key, market);
    keep(env, &key, market.closes_at);
    keep_contract(env, market.closes_at);
}

pub fn position(env: &Env, market_id: u32, trader: &Address) -> Option<Position> {
    env.storage().persistent().get(&Key::Position(market_id, trader.clone()))
}

pub fn save_position(env: &Env, market_id: u32, trader: &Address, position: &Position, closes_at: u64) {
    let key = Key::Position(market_id, trader.clone());
    env.storage().persistent().set(&key, position);
    keep(env, &key, closes_at);
}

pub fn trader(env: &Env, market_id: u32, number: u32) -> Option<Address> {
    env.storage().persistent().get(&Key::Trader(market_id, number))
}

pub fn save_trader(env: &Env, market_id: u32, number: u32, trader: &Address, closes_at: u64) {
    let key = Key::Trader(market_id, number);
    env.storage().persistent().set(&key, trader);
    keep(env, &key, closes_at);
}

fn keep<K: IntoVal<Env, Val>>(env: &Env, key: &K, closes_at: u64) {
    let ledgers = ledgers_to_keep(env, closes_at);
    env.storage().persistent().extend_ttl(key, ledgers - LEDGERS_PER_DAY, ledgers);
}

fn keep_contract(env: &Env, closes_at: u64) {
    let ledgers = ledgers_to_keep(env, closes_at);
    env.storage().instance().extend_ttl(ledgers - LEDGERS_PER_DAY, ledgers);
}

fn ledgers_to_keep(env: &Env, closes_at: u64) -> u32 {
    let seconds = closes_at.saturating_sub(env.ledger().timestamp()) + KEEP_AFTER_CLOSE;
    let ledgers = seconds / LEDGER_SECONDS;
    ledgers.min(env.storage().max_ttl() as u64) as u32
}
