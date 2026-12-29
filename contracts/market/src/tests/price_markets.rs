use soroban_sdk::testutils::{Address as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{symbol_short, Address, IntoVal, Vec};

use super::{bell, Setup, ENOUGH, HALF_HOUR, ONE, OPENING_PRICE, START, WEEK};
use crate::{Error, Feed, Order, PositionStatus, PriceTerms, Source, Status};

const MINUTE: u64 = 60;
const HOUR: u64 = 60 * MINUTE;
/// The markets of these tests have ranges of 1 percent, and the opening price is the lower edge of 5.
const COUNT: usize = 10;
const ABOVE_OPENING: u32 = 5;

fn open_short(setup: &Setup) -> u32 {
    setup.open(1_000 * ONE, &bell(COUNT, 1.5), HALF_HOUR)
}

fn is_near(found: i128, expected: i128) -> bool {
    (found - expected).abs() <= 2
}

#[test]
fn opening_stores_the_terms_and_takes_the_backing() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let short = setup.market.market(&id);
    assert_eq!(short.vault, 1_000 * ONE);
    assert_eq!(setup.usdc.balance(&setup.market.address), 1_000 * ONE);
    let Source::Price(source) = setup.market.source(&id) else { panic!("not a price market") };
    assert_eq!(source.opening_rate, OPENING_PRICE);
    assert_eq!(setup.market.market_count(), 1);
}

#[test]
fn trading_stops_before_the_prices_that_decide_come_about() {
    let setup = Setup::new();
    let cases = [
        (10 * MINUTE, 5 * MINUTE),
        (20 * MINUTE, 5 * MINUTE),
        (HALF_HOUR, 15 * MINUTE),
        (75 * MINUTE, 75 * MINUTE / 4),
        (23 * HOUR, 23 * HOUR / 4),
        (WEEK, WEEK / 4),
    ];
    for (duration, closed) in cases {
        let market = setup.market.market(&setup.open(1_000 * ONE, &bell(COUNT, 1.5), duration));
        assert_eq!(market.trading_ends_at, market.closes_at - closed, "{duration}");
    }
}

#[test]
fn opening_refuses_unsafe_terms() {
    let setup = Setup::new();
    let open = |backing: i128, first_edge: i128, step: i128, weights: &[u32], closes_at: u64| {
        let weights = Vec::from_slice(&setup.env, weights);
        let good = setup.terms(1_000 * ONE, &[1, 1], HALF_HOUR);
        let bad = PriceTerms { backing, first_edge, step, weights, closes_at, ..good.clone() };
        // One bad market keeps the good one from opening too.
        let terms = Vec::from_array(&setup.env, [good, bad]);
        let refusal = setup.market.try_create_price_markets(&setup.creator, &terms);
        assert_eq!(setup.market.market_count(), 0);
        refusal.unwrap_err().unwrap()
    };
    let close = START + HALF_HOUR;
    let pool = 1_000 * ONE;
    assert_eq!(open(ONE, ONE, ONE, &[1, 1], close), Error::BackingOutOfRange);
    assert_eq!(open(100_001 * ONE, ONE, ONE, &[1, 1], close), Error::BackingOutOfRange);
    assert_eq!(open(pool, 0, ONE, &[1, 1], close), Error::EdgesInvalid);
    assert_eq!(open(pool, ONE, 0, &[1, 1], close), Error::EdgesInvalid);
    assert_eq!(open(pool, ONE, ONE / 2, &[1, 1], close), Error::EdgesInvalid);
    assert_eq!(open(pool, 3 * ONE, 2 * ONE, &[1, 1], close), Error::EdgesInvalid);
    assert_eq!(open(pool, 10 * OPENING_PRICE, OPENING_PRICE, &[1; 3], close), Error::EdgesInvalid);
    assert_eq!(open(pool, i128::MAX / ONE * ONE, ONE, &[1; 3], close), Error::EdgesInvalid);
    assert_eq!(open(pool, ONE, ONE, &[1, 0], close), Error::ChancesInvalid);
    assert_eq!(open(pool, ONE, ONE, &[1, 1], close + 1), Error::CloseNotOnPriceTime);
    assert_eq!(open(pool, ONE, ONE, &[1, 1], START + 300), Error::DurationOutOfRange);
    assert_eq!(open(pool, ONE, ONE, &[1, 1], START - 300), Error::DurationOutOfRange);
    assert_eq!(open(pool, ONE, ONE, &[1, 1], START + 100 * 24 * HOUR), Error::DurationOutOfRange);
    setup.set_time(START + HOUR);
    assert_eq!(open(pool, ONE, ONE, &[1, 1], START + 2 * HOUR), Error::OpeningPriceUnavailable);
    setup.feed.set(&0, &(START + HOUR));
    assert_eq!(open(pool, ONE, ONE, &[1, 1], START + 2 * HOUR), Error::OpeningPriceUnavailable);
}

#[test]
fn several_markets_open_and_settle_together() {
    let setup = Setup::new();
    let start = setup.usdc.balance(&setup.creator);
    let durations = [10 * MINUTE, 15 * MINUTE, WEEK];
    let terms = durations.map(|duration| setup.terms(1_000 * ONE, &bell(COUNT, 1.5), duration));
    let ids = setup.market.create_price_markets(&setup.creator, &Vec::from_array(&setup.env, terms));
    assert_eq!(ids, Vec::from_array(&setup.env, [1, 2, 3]));
    assert_eq!(setup.usdc.balance(&setup.creator), start - 3_000 * ONE);
    let trader = setup.trader();
    setup.trade(2, &trader, &[(5, 5, 10 * ONE)]);

    setup.close_at(1, OPENING_PRICE * 101 / 100, 2);
    setup.close_at(2, OPENING_PRICE, 1);
    setup.env.set_auths(&[]);
    let asked = Vec::from_array(&setup.env, [1, 2, 3, 9]);
    let settled = setup.market.settle_many(&asked);
    assert_eq!(settled, Vec::from_array(&setup.env, [Some(6), Some(5), None, None]));
    assert_eq!(setup.market.market(&3).status, Status::Open);
    // Nobody traded in the first market, so its pool is back. The second still owes a payment.
    assert_eq!((setup.market.market(&1).status, setup.market.market(&1).vault), (Status::Settled, 0));
    assert_eq!(setup.usdc.balance(&setup.creator), start - 2_000 * ONE);
    assert_eq!(setup.market.claim(&2, &trader), 10 * ONE);
    setup.market.withdraw_pool(&2);
    assert_eq!(setup.market.settle_many(&asked), Vec::from_array(&setup.env, [None, None, None, None]));
}

#[test]
fn a_very_short_market_follows_its_last_price_alone() {
    let setup = Setup::new();
    let open = || setup.open(1_000 * ONE, &bell(COUNT, 1.5), 10 * MINUTE);
    let (moving, frozen) = (open(), open());
    let close = START + 10 * MINUTE;
    setup.set_time(close);
    setup.feed.set(&(OPENING_PRICE * 102 / 100), &close);
    assert_eq!(setup.market.try_settle(&moving).unwrap_err().unwrap(), Error::PriceMissing);
    setup.feed.set(&(OPENING_PRICE * 9), &(close - 5 * MINUTE));
    assert_eq!(setup.market.settle(&moving), 7);

    setup.feed.set(&(OPENING_PRICE * 102 / 100), &(close - 5 * MINUTE));
    assert_eq!(setup.market.try_settle(&frozen).unwrap_err().unwrap(), Error::PriceFrozen);
    setup.market.void(&frozen);
    assert_eq!(setup.usdc.balance(&setup.market.address), 0);
}

#[test]
fn a_pool_that_cannot_be_returned_waits_for_its_creator() {
    let setup = Setup::new();
    let id = open_short(&setup);
    setup.close_at(id, OPENING_PRICE, 3);
    setup.usdc_admin.set_authorized(&setup.creator, &false);
    setup.market.settle(&id);
    assert_eq!(setup.market.market(&id).vault, 1_000 * ONE);
    setup.usdc_admin.set_authorized(&setup.creator, &true);
    assert_eq!(setup.market.withdraw_pool(&id), 1_000 * ONE);
    assert_eq!(setup.market.try_withdraw_pool(&id).unwrap_err().unwrap(), Error::AlreadyPaid);
}

#[test]
fn a_purchase_costs_what_its_quote_says_and_moves_every_range() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let trader = setup.trader();
    let before = setup.usdc.balance(&trader);
    let opening = setup.market.forecast(&id).chances;
    let orders = [(5, 6, 200 * ONE)];

    let quote = setup.market.quote(&id, &Some(trader.clone()), &setup.orders(&orders));
    assert_eq!(quote, setup.market.quote(&id, &None, &setup.orders(&orders)));
    assert_eq!(quote, setup.trade(id, &trader, &orders));
    assert_eq!(quote.payment, quote.cost);
    assert_eq!(quote.fee, (quote.cost - quote.fee + 99) / 100);
    assert_eq!(setup.usdc.balance(&trader), before - quote.payment);

    let market = setup.market.market(&id);
    assert_eq!((market.trades, market.traders, market.unpaid_positions), (1, 1, 1));
    assert_eq!(market.volume, quote.cost - quote.fee);
    assert_eq!(setup.market.traders(&id, &0, &10), Vec::from_array(&setup.env, [trader.clone()]));
    let shares = setup.market.position(&id, &trader).unwrap().shares;
    for (i, chance) in setup.market.forecast(&id).chances.iter().enumerate() {
        let is_bought = (5..=6).contains(&i);
        assert_eq!(chance > opening.get(i as u32).unwrap(), is_bought);
        assert_eq!(shares.get(i as u32), Some(if is_bought { 200 * ONE } else { 0 }));
    }
}

#[test]
fn no_on_one_range_is_yes_on_all_the_others() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let trader = setup.trader();
    let shares = 100 * ONE;
    setup.trade(id, &trader, &[(0, 4, shares), (6, 9, shares)]);
    setup.close_at(id, OPENING_PRICE * 1_005 / 1_000, 3);
    assert_eq!(setup.market.settle(&id), ABOVE_OPENING);
    assert_eq!(setup.market.claim(&id, &trader), 0);

    let id = open_short_again(&setup);
    setup.trade(id, &trader, &[(0, 4, shares), (6, 9, shares)]);
    setup.close_at(id, OPENING_PRICE * 995 / 1_000, 3);
    assert_eq!(setup.market.settle(&id), ABOVE_OPENING - 1);
    assert_eq!(setup.market.claim(&id, &trader), shares);
}

/// Opens a second market around 0.40 dollars after the clock has moved.
fn open_short_again(setup: &Setup) -> u32 {
    setup.feed.set(&OPENING_PRICE, &setup.now());
    open_short(setup)
}

#[test]
fn a_trade_is_refused_when_its_terms_do_not_hold() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let trader = setup.trader();
    let refusal = |orders: &[(u32, u32, i128)], max_cost: i128, expires_at: u64| {
        let orders = setup.orders(orders);
        let refusal = setup.market.try_trade(&id, &trader, &orders, &max_cost, &expires_at);
        refusal.unwrap_err().unwrap()
    };
    let cost = setup.market.quote(&id, &None, &setup.orders(&[(5, 5, 100 * ONE)])).cost;
    assert_eq!(refusal(&[(5, 5, 100 * ONE)], cost - 1, u64::MAX), Error::CostAboveLimit);
    assert_eq!(refusal(&[(5, 5, 100 * ONE)], cost, START - 1), Error::QuoteExpired);
    assert_eq!(refusal(&[(5, 5, ONE / 100)], cost, u64::MAX), Error::TradeTooSmall);
    assert_eq!(refusal(&[], cost, u64::MAX), Error::TradeTooSmall);
    assert_eq!(refusal(&[(5, 10, ONE)], cost, u64::MAX), Error::OrderInvalid);
    assert_eq!(refusal(&[(5, 5, ONE); 65], cost, u64::MAX), Error::OrderInvalid);
    assert_eq!(refusal(&[(5, 5, -ONE)], cost, u64::MAX), Error::NotEnoughShares);
    assert_eq!(refusal(&[(5, 5, 10 * ONE), (5, 5, -11 * ONE)], cost, u64::MAX), Error::NotEnoughShares);
    assert_eq!(refusal(&[(5, 5, 90_000 * ONE)], i128::MAX, u64::MAX), Error::ForecastLimit);
    setup.set_time(START + 15 * MINUTE);
    assert_eq!(refusal(&[(5, 5, 100 * ONE)], cost, u64::MAX), Error::TradingEnded);
}

#[test]
fn only_the_trader_can_trade() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let trader = setup.trader();
    setup.env.set_auths(&[]);
    let orders = setup.orders(&[(5, 5, 100 * ONE)]);
    assert!(setup.market.try_trade(&id, &trader, &orders, &ENOUGH, &u64::MAX).is_err());
}

#[test]
fn a_signed_trade_still_lands_after_someone_else_traded() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let (trader, other) = (setup.trader(), setup.trader());
    let before = setup.usdc.balance(&trader);
    let orders = setup.orders(&[(5, 6, 100 * ONE)]);
    let seen = setup.market.quote(&id, &Some(trader.clone()), &orders);
    let limit = seen.cost + ONE;
    let transfer = MockAuthInvoke {
        contract: &setup.usdc.address,
        fn_name: "transfer",
        args: (&trader, &setup.market.address, limit).into_val(&setup.env),
        sub_invokes: &[],
    };
    let trade = MockAuthInvoke {
        contract: &setup.market.address,
        fn_name: "trade",
        args: (id, &trader, orders.clone(), limit, u64::MAX).into_val(&setup.env),
        sub_invokes: &[transfer],
    };
    setup.trade(id, &other, &[(6, 6, 5 * ONE)]);
    setup.set_time(START + 5);
    setup.env.mock_auths(&[MockAuth { address: &trader, invoke: &trade }]);
    let paid = setup.market.trade(&id, &trader, &orders, &limit, &u64::MAX);
    assert!(paid.cost > seen.cost);
    assert_eq!(setup.usdc.balance(&trader), before - paid.payment);
}

#[test]
fn a_sale_returns_the_traders_money_at_once_and_the_profit_with_the_result() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let (early, late) = (setup.trader(), setup.trader());
    let start = setup.usdc.balance(&early);
    let entry = setup.trade(id, &early, &[(7, 7, 300 * ONE)]);
    setup.trade(id, &late, &[(7, 7, 1_000 * ONE)]);

    let sell = [(7, 7, -300 * ONE)];
    let asked = setup.market.quote(&id, &Some(early.clone()), &setup.orders(&sell));
    let profit = -asked.cost - entry.cost;
    assert!(profit > 0);
    assert_eq!(asked.payment, -entry.payment);
    let too_much = setup.market.try_trade(&id, &early, &setup.orders(&sell), &(asked.cost - 1), &u64::MAX);
    assert_eq!(too_much.unwrap_err().unwrap(), Error::CostAboveLimit);
    setup.market.trade(&id, &early, &setup.orders(&sell), &asked.cost, &u64::MAX);
    assert_eq!(setup.usdc.balance(&early), start);

    // The profit that waits is spent before new money is.
    let next = setup.trade(id, &early, &[(0, 0, 100 * ONE)]);
    assert_eq!(next.payment, (next.cost - profit).max(0));
    let left = (profit - next.cost).max(0);

    setup.close_at(id, OPENING_PRICE * 2, 3);
    assert_eq!(setup.market.settle(&id), COUNT as u32 - 1);
    assert_eq!(setup.market.claim(&id, &early), left);
}

#[test]
fn the_winning_range_pays_one_dollar_a_share_and_anyone_can_deliver_it() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let (right, wrong) = (setup.trader(), setup.trader());
    let start = setup.usdc.balance(&right);
    let paid = setup.trade(id, &right, &[(6, 6, 250 * ONE)]).payment;
    setup.trade(id, &wrong, &[(3, 3, 250 * ONE)]);
    assert_eq!(setup.market.try_claim(&id, &right).unwrap_err().unwrap(), Error::NotFinished);
    assert_eq!(setup.market.try_withdraw_pool(&id).unwrap_err().unwrap(), Error::NotFinished);

    setup.close_at(id, OPENING_PRICE * 101 / 100, 3);
    assert_eq!(setup.market.settle(&id), 6);
    let market = setup.market.market(&id);
    assert_eq!((market.status, market.result), (Status::Settled, 6));
    assert_eq!(market.closing_rate, OPENING_PRICE * 101 / 100);
    assert_eq!(setup.market.try_withdraw_pool(&id).unwrap_err().unwrap(), Error::PositionsUnpaid);
    setup.env.set_auths(&[]);
    assert_eq!(setup.market.claim(&id, &right), 250 * ONE);
    assert_eq!(setup.market.claim(&id, &wrong), 0);
    assert_eq!(setup.usdc.balance(&right), start - paid + 250 * ONE);
    assert_eq!(setup.market.try_claim(&id, &right).unwrap_err().unwrap(), Error::AlreadyPaid);

    setup.market.withdraw_pool(&id);
    assert_eq!(setup.usdc.balance(&setup.market.address), 0);
    assert_eq!(setup.market.try_withdraw_pool(&id).unwrap_err().unwrap(), Error::AlreadyPaid);
}

#[test]
fn the_result_is_the_middle_price_whenever_someone_settles() {
    let setup = Setup::new();
    let ids = [open_short(&setup), open_short(&setup)];
    let close = START + HALF_HOUR;
    assert_eq!(setup.market.try_settle(&ids[0]).unwrap_err().unwrap(), Error::NotClosed);
    setup.feed.set(&(OPENING_PRICE * 102 / 100), &(close - 600));
    setup.feed.set(&(OPENING_PRICE * 9), &(close - 300));
    setup.set_time(close);
    assert_eq!(setup.market.try_settle(&ids[0]).unwrap_err().unwrap(), Error::PriceMissing);
    setup.feed.set(&(OPENING_PRICE * 101 / 100), &close);
    assert_eq!(setup.market.settle(&ids[0]), 7);
    assert_eq!(setup.market.try_settle(&ids[0]).unwrap_err().unwrap(), Error::AlreadyFinished);

    setup.set_time(close + 15 * HOUR);
    setup.feed.set(&(OPENING_PRICE * 2), &(close + 15 * HOUR));
    assert_eq!(setup.market.settle(&ids[1]), 7);
}

#[test]
fn a_price_of_another_time_or_of_nothing_counts_as_missing() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let close = START + HALF_HOUR;
    setup.feed.set(&(OPENING_PRICE + 1), &(close - 600));
    setup.feed.set(&(OPENING_PRICE - 1), &(close - 300));
    setup.set_time(close);
    setup.feed.set_wrong(&OPENING_PRICE, &close, &(close - 300));
    assert_eq!(setup.market.try_settle(&id).unwrap_err().unwrap(), Error::PriceMissing);
    setup.feed.set(&0, &close);
    assert_eq!(setup.market.try_settle(&id).unwrap_err().unwrap(), Error::PriceMissing);
    setup.feed.set(&OPENING_PRICE, &close);
    assert_eq!(setup.market.settle(&id), 5);
}

#[test]
fn a_range_includes_its_lower_edge_only() {
    let setup = Setup::new();
    let step = OPENING_PRICE / 100;
    let lowest_edge = OPENING_PRICE - 4 * step;
    let cases = [
        (1, 0),
        (lowest_edge - 1, 0),
        (lowest_edge, 1),
        (OPENING_PRICE - 1, 4),
        (OPENING_PRICE, 5),
        (OPENING_PRICE + 4 * step - 1, 8),
        (OPENING_PRICE + 4 * step, 9),
        (i128::MAX / 2, 9),
    ];
    for (price, range) in cases {
        let id = open_short_again(&setup);
        let close = setup.now() + HALF_HOUR;
        setup.feed.set(&(price + 1), &(close - 600));
        setup.feed.set(&price, &(close - 300));
        setup.feed.set(&price, &close);
        setup.set_time(close);
        assert_eq!(setup.market.settle(&id), range, "{price}");
    }
}

#[test]
fn an_inverted_market_follows_units_per_dollar() {
    let setup = Setup::new();
    // From 20 to 21 pesos per dollar, in steps of 0.25.
    let one = 100_000_000_000_000;
    setup.feed.set(&(one / 20), &START);
    let terms = PriceTerms {
        feed: Feed::Currencies,
        asset: symbol_short!("MXN"),
        inverted: true,
        first_edge: 20 * one,
        step: one / 4,
        ..setup.terms(5_000 * ONE, &[1; 6], WEEK)
    };
    let terms = Vec::from_array(&setup.env, [terms]);
    let id = setup.market.create_price_markets(&setup.creator, &terms).get_unchecked(0);
    let Source::Price(source) = setup.market.source(&id) else { panic!("not a price market") };
    assert_eq!(source.opening_rate, 20 * one);
    setup.close_at(id, one * 100 / 2_060, 12);
    assert_eq!(setup.market.settle(&id), 3);
    assert!((setup.market.market(&id).closing_rate - 206 * one / 10).abs() < one / 1_000_000);
}

#[test]
fn a_healthy_market_cannot_be_refunded() {
    let setup = Setup::new();
    let id = open_short(&setup);
    assert_eq!(setup.market.try_void(&id).unwrap_err().unwrap(), Error::NotClosed);
    setup.close_at(id, OPENING_PRICE, 3);
    assert_eq!(setup.market.try_void(&id).unwrap_err().unwrap(), Error::CanBeSettled);
    setup.set_time(START + HALF_HOUR + 5 * HOUR);
    assert_eq!(setup.market.try_void(&id).unwrap_err().unwrap(), Error::CanBeSettled);
}

#[test]
fn a_refund_returns_everything_even_after_someone_sold_with_a_profit() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let traders = [setup.trader(), setup.trader()];
    let start = setup.usdc.balance(&traders[0]);
    let creator_start = setup.usdc.balance(&setup.creator);
    setup.trade(id, &traders[0], &[(7, 7, 300 * ONE)]);
    setup.trade(id, &traders[1], &[(7, 7, 1_000 * ONE)]);
    setup.trade(id, &traders[0], &[(7, 7, -300 * ONE)]);
    setup.trade(id, &traders[1], &[(2, 3, 50 * ONE), (7, 7, -100 * ONE)]);

    setup.set_time(START + HALF_HOUR + HOUR - 1);
    assert_eq!(setup.market.try_void(&id).unwrap_err().unwrap(), Error::PriceMissing);
    setup.set_time(START + HALF_HOUR + HOUR);
    setup.market.void(&id);
    assert_eq!(setup.market.market(&id).status, Status::Refunded);
    for trader in &traders {
        setup.market.claim(&id, trader);
        assert_eq!(setup.usdc.balance(trader), start);
    }
    setup.market.withdraw_pool(&id);
    assert_eq!(setup.usdc.balance(&setup.creator), creator_start + 1_000 * ONE);
}

#[test]
fn a_frozen_price_cannot_settle_but_can_be_refunded_at_once() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let close = START + HALF_HOUR;
    for time in [close - 900, close - 600, close - 300, close] {
        setup.feed.set(&OPENING_PRICE, &time);
    }
    setup.set_time(close);
    assert_eq!(setup.market.try_settle(&id).unwrap_err().unwrap(), Error::PriceFrozen);
    setup.market.void(&id);
    assert_eq!(setup.market.try_settle(&id).unwrap_err().unwrap(), Error::AlreadyFinished);
}

#[test]
fn a_price_that_stood_still_only_after_trading_ended_settles() {
    let setup = Setup::new();
    let (short, long) = (open_short(&setup), setup.open(1_000 * ONE, &bell(COUNT, 1.5), WEEK));
    let closed_and_earlier = [(short, START + HALF_HOUR, 3, 900), (long, START + WEEK, 12, 12 * HOUR)];
    for (id, close, count, earlier) in closed_and_earlier {
        for i in 0..count {
            setup.feed.set(&(OPENING_PRICE * 101 / 100), &(close - i * 5 * MINUTE));
        }
        setup.set_time(close);
        assert_eq!(setup.market.try_settle(&id).unwrap_err().unwrap(), Error::PriceMissing);
        setup.feed.set(&OPENING_PRICE, &(close - earlier));
        assert_eq!(setup.market.settle(&id), 6);
    }
}

#[test]
fn a_feed_that_fails_holds_up_nothing_else_and_is_refunded_after_a_week() {
    let setup = Setup::new();
    let (failed, strange) = (open_short(&setup), open_short(&setup));
    let close = START + HALF_HOUR;
    setup.close_at(failed, OPENING_PRICE, 3);
    setup.feed.set_strange(&close);
    assert_eq!(setup.market.try_settle(&strange).unwrap_err().unwrap(), Error::FeedFailed);

    setup.feed.set_broken(&true);
    let ids = Vec::from_array(&setup.env, [failed, strange]);
    assert_eq!(setup.market.settle_many(&ids), Vec::from_array(&setup.env, [None, None]));
    setup.set_time(close + WEEK - 1);
    assert_eq!(setup.market.try_void(&failed).unwrap_err().unwrap(), Error::FeedFailed);
    assert_eq!(setup.market.void_many(&ids), Vec::from_array(&setup.env, [false, false]));
    setup.set_time(close + WEEK);
    assert_eq!(setup.market.void_many(&ids), Vec::from_array(&setup.env, [true, true]));
    assert_eq!(setup.usdc.balance(&setup.market.address), 0);
}

#[test]
fn several_positions_are_paid_together() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let (right, wrong, stranger) = (setup.trader(), setup.trader(), setup.trader());
    setup.trade(id, &right, &[(6, 6, 100 * ONE)]);
    setup.trade(id, &wrong, &[(3, 3, 100 * ONE)]);
    let asked = Vec::from_array(&setup.env, [right.clone(), stranger, wrong, right]);
    assert_eq!(setup.market.claim_many(&id, &asked), Vec::from_array(&setup.env, [None, None, None, None]));

    setup.close_at(id, OPENING_PRICE * 101 / 100, 3);
    setup.market.settle(&id);
    let paid = [Some(100 * ONE), None, Some(0), None];
    assert_eq!(setup.market.claim_many(&id, &asked), Vec::from_array(&setup.env, paid));
    setup.market.withdraw_pool(&id);
    assert_eq!(setup.usdc.balance(&setup.market.address), 0);
}

#[test]
fn a_failed_payment_waits_and_does_not_block_the_pool() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let trader = setup.trader();
    setup.trade(id, &trader, &[(6, 6, 100 * ONE)]);
    setup.close_at(id, OPENING_PRICE * 101 / 100, 3);
    setup.market.settle(&id);

    setup.usdc_admin.set_authorized(&trader, &false);
    let owed = setup.market.claim(&id, &trader);
    assert_eq!(owed, 100 * ONE);
    assert_eq!(setup.market.position(&id, &trader).unwrap().status, PositionStatus::Waiting);
    setup.market.withdraw_pool(&id);
    assert_eq!(setup.usdc.balance(&setup.market.address), owed);

    setup.usdc_admin.set_authorized(&trader, &true);
    let before = setup.usdc.balance(&trader);
    assert_eq!(setup.market.claim(&id, &trader), owed);
    assert_eq!(setup.usdc.balance(&trader), before + owed);
    assert_eq!(setup.usdc.balance(&setup.market.address), 0);
    assert_eq!(setup.market.try_claim(&id, &trader).unwrap_err().unwrap(), Error::AlreadyPaid);
}

#[test]
fn the_same_trade_costs_more_when_less_time_is_left() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let orders = setup.orders(&[(5, 5, 100 * ONE)]);
    let early = setup.market.quote(&id, &None, &orders).cost;
    setup.set_time(START + 10 * MINUTE);
    assert!(setup.market.quote(&id, &None, &orders).cost > early);
}

#[test]
fn everyone_can_sell_until_the_last_second_of_trading() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let trader = setup.trader();
    setup.trade(id, &trader, &[(5, 5, 100 * ONE)]);
    setup.set_time(setup.market.market(&id).trading_ends_at - 1);
    let sold = setup.trade(id, &trader, &[(5, 5, -100 * ONE)]);
    assert!(sold.payment < 0);
}

#[test]
fn a_full_market_fits_the_limits_of_the_network() {
    let setup = Setup::new();
    let id = setup.open(5_000 * ONE, &bell(64, 10.0), WEEK);
    let trader = setup.trader();
    let every_range: std::vec::Vec<_> = (0..64).map(|i| (i, i, (i as i128 + 1) * ONE)).collect();
    setup.env.cost_estimate().budget().reset_default();
    setup.trade(id, &trader, &every_range);
    let used = setup.env.cost_estimate().budget().cpu_instruction_cost();
    assert!(used < 100_000_000, "{used}");
}

#[test]
fn rounding_a_cost_stays_within_a_unit_for_each_order() {
    let setup = Setup::new();
    let id = open_short(&setup);
    let cost = |orders: &[(u32, u32, i128)]| {
        let quote = setup.market.quote(&id, &None, &setup.orders(orders));
        quote.cost - quote.fee
    };
    let whole = cost(&[(5, 5, 90 * ONE)]);
    assert!(is_near(cost(&[(5, 5, 30 * ONE), (5, 5, 60 * ONE)]), whole));
}

#[test]
fn unknown_markets_and_positions_are_reported() {
    let setup = Setup::new();
    let nobody = Address::generate(&setup.env);
    assert_eq!(setup.market.try_market(&7).unwrap_err().unwrap(), Error::MarketNotFound);
    let id = open_short(&setup);
    assert_eq!(setup.market.try_claim(&id, &nobody).unwrap_err().unwrap(), Error::PositionNotFound);
    assert_eq!(setup.market.position(&id, &nobody), None);
    let order = Order { first: 0, last: 0, shares: ONE };
    let orders = Vec::from_array(&setup.env, [order]);
    assert_eq!(setup.market.try_quote(&7, &None, &orders).unwrap_err().unwrap(), Error::MarketNotFound);
}
