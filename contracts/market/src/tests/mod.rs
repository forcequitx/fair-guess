mod event_markets;
mod maths;
mod price_markets;
mod shared_numbers;
mod solvency;

use soroban_sdk::testutils::{Address as _, EnvTestConfig, IssuerFlags, Ledger as _};
use soroban_sdk::token::{StellarAssetClient, TokenClient};
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env, Map, Val, Vec};

use crate::price_feed::{Asset, PriceData, PRICE_INTERVAL};
use crate::{FairGuess, FairGuessClient, Feed, Order, PriceTerms, Quote};

/// A time at which the feed publishes a price.
const START: u64 = 1_798_000_200;
const ONE: i128 = 10_000_000;
const HALF_HOUR: u64 = 30 * 60;
const WEEK: u64 = 7 * 24 * 60 * 60;
/// 0.40 dollars, with the 14 decimals of the feed.
const OPENING_PRICE: i128 = 40_000_000_000_000;
/// A cost limit that no trade in the tests reaches and that every trader can pay.
const ENOUGH: i128 = 100_000 * ONE;

#[contracttype]
enum FeedKey {
    At(u64),
    Latest,
    IsBroken,
}

/// Stands in for Reflector: it only knows the prices a test gives it.
#[contract]
struct TestFeed;

#[contractimpl]
impl TestFeed {
    pub fn set(env: Env, price: i128, timestamp: u64) {
        let data = PriceData { price, timestamp };
        env.storage().instance().set(&FeedKey::At(timestamp), &data);
        env.storage().instance().set(&FeedKey::Latest, &data);
    }

    /// Answers a question about `asked` with a price of another time.
    pub fn set_wrong(env: Env, price: i128, asked: u64, timestamp: u64) {
        env.storage().instance().set(&FeedKey::At(asked), &PriceData { price, timestamp });
    }

    pub fn lastprice(env: Env, _asset: Asset) -> Option<PriceData> {
        env.storage().instance().get(&FeedKey::Latest)
    }

    /// Answers the next questions with an error, until it is repaired.
    pub fn set_broken(env: Env, is_broken: bool) {
        env.storage().instance().set(&FeedKey::IsBroken, &is_broken);
    }

    /// Answers a question about `asked` in a form that no price has.
    pub fn set_strange(env: Env, asked: u64) {
        let answer = Map::from_array(&env, [(symbol_short!("price"), symbol_short!("high"))]);
        env.storage().instance().set(&FeedKey::At(asked), &answer);
    }

    pub fn price(env: Env, _asset: Asset, timestamp: u64) -> Option<Val> {
        let store = env.storage().instance();
        assert!(!store.get(&FeedKey::IsBroken).unwrap_or(false));
        store.get(&FeedKey::At(timestamp))
    }
}

struct Setup {
    env: Env,
    market: FairGuessClient<'static>,
    feed: TestFeedClient<'static>,
    usdc: TokenClient<'static>,
    usdc_admin: StellarAssetClient<'static>,
    creator: Address,
    resolver: Address,
}

impl Setup {
    fn new() -> Setup {
        let env = Env::new_with_config(EnvTestConfig { capture_snapshot_at_drop: false });
        env.mock_all_auths();
        env.cost_estimate().budget().reset_unlimited();
        env.ledger().set_timestamp(START);
        let issuer = env.register_stellar_asset_contract_v2(Address::generate(&env));
        issuer.issuer().set_flag(IssuerFlags::RevocableFlag);
        let feed = env.register(TestFeed, ());
        let resolver = Address::generate(&env);
        let market = env.register(FairGuess, (issuer.address(), &feed, &feed, &resolver));
        let setup = Setup {
            market: FairGuessClient::new(&env, &market),
            feed: TestFeedClient::new(&env, &feed),
            usdc: TokenClient::new(&env, &issuer.address()),
            usdc_admin: StellarAssetClient::new(&env, &issuer.address()),
            creator: Address::generate(&env),
            resolver,
            env,
        };
        setup.usdc_admin.mint(&setup.creator, &(1_000_000 * ONE));
        setup.usdc_admin.mint(&setup.resolver, &(1_000_000 * ONE));
        setup.feed.set(&OPENING_PRICE, &START);
        setup
    }

    fn trader(&self) -> Address {
        let trader = Address::generate(&self.env);
        self.usdc_admin.mint(&trader, &(1_000_000 * ONE));
        trader
    }

    /// Ranges of 1 percent around the opening price of 0.40 dollars, which is the edge in the middle.
    fn terms(&self, backing: i128, weights: &[u32], duration: u64) -> PriceTerms {
        let step = OPENING_PRICE / 100;
        PriceTerms {
            feed: Feed::Crypto,
            asset: symbol_short!("XLM"),
            inverted: false,
            first_edge: OPENING_PRICE - (weights.len() as i128 / 2 - 1) * step,
            step,
            weights: Vec::from_slice(&self.env, weights),
            backing,
            closes_at: self.now() + duration,
        }
    }

    fn open(&self, backing: i128, weights: &[u32], duration: u64) -> u32 {
        let terms = Vec::from_array(&self.env, [self.terms(backing, weights, duration)]);
        self.market.create_price_markets(&self.creator, &terms).get_unchecked(0)
    }

    fn orders(&self, orders: &[(u32, u32, i128)]) -> Vec<Order> {
        let order = |&(first, last, shares): &(u32, u32, i128)| Order { first, last, shares };
        Vec::from_iter(&self.env, orders.iter().map(order))
    }

    fn trade(&self, id: u32, trader: &Address, orders: &[(u32, u32, i128)]) -> Quote {
        self.market.trade(&id, trader, &self.orders(orders), &ENOUGH, &u64::MAX)
    }

    fn now(&self) -> u64 {
        self.env.ledger().timestamp()
    }

    fn set_time(&self, time: u64) {
        self.env.ledger().set_timestamp(time);
    }

    /// Moves to the close and publishes `count` prices that end at `price`, each a little different.
    fn close_at(&self, id: u32, price: i128, count: u64) {
        let closes_at = self.market.market(&id).closes_at;
        for i in (0..count).rev() {
            let nudge = if i % 2 == 0 { i as i128 } else { -(i as i128) };
            self.feed.set(&(price + nudge), &(closes_at - i * PRICE_INTERVAL));
        }
        self.set_time(closes_at);
    }
}

/// Weights of a bell with its top in the middle range, and a small chance for every range.
fn bell(count: usize, width: f64) -> std::vec::Vec<u32> {
    let middle = (count as f64 - 1.0) / 2.0;
    let height = |i: usize| (-((i as f64 - middle) / width).powi(2) / 2.0).exp();
    let total: f64 = (0..count).map(height).sum();
    (0..count).map(|i| ((0.95 * height(i) / total + 0.05 / count as f64) * 1e6) as u32).collect()
}

/// SplitMix64: repeatable random numbers from a seed.
struct Random(u64);

impl Random {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
        z ^ (z >> 31)
    }

    fn between(&mut self, low: f64, high: f64) -> f64 {
        low + (high - low) * (self.next() >> 11) as f64 / (1u64 << 53) as f64
    }

    fn below(&mut self, limit: u64) -> u64 {
        self.next() % limit
    }
}
