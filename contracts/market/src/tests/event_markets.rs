use soroban_sdk::{String, Vec};

use super::{Setup, HALF_HOUR, ONE, START};
use crate::{Error, EventSource, Source, Status};

const DAY: u64 = 24 * 60 * 60;
const TWO_DAYS: u64 = 2 * DAY;
const LABELS: [&str; 5] = ["300-319", "320-339", "340-359", "360-379", "380-399"];
/// The odds of a question do not have to look like a bell.
const WEIGHTS: [u32; 5] = [30, 10, 5, 20, 35];

fn question(setup: &Setup) -> EventSource {
    let text = |text: &str| String::from_str(&setup.env, text);
    EventSource {
        title: text("How many posts this week?"),
        page: text("how-many-posts-this-week"),
        unit: text("posts"),
        labels: Vec::from_iter(&setup.env, LABELS.map(text)),
    }
}

fn try_open(setup: &Setup, question: &EventSource, weights: &[u32]) -> Option<Error> {
    let weights = Vec::from_slice(&setup.env, weights);
    let closes_at = START + TWO_DAYS;
    let opened = setup.market.try_create_event_market(question, &weights, &(2_000 * ONE), &closes_at);
    opened.err().map(|refusal| refusal.unwrap())
}

fn open(setup: &Setup) -> u32 {
    assert_eq!(try_open(setup, &question(setup), &WEIGHTS), None);
    setup.market.market_count()
}

#[test]
fn only_the_resolver_opens_event_markets() {
    let setup = Setup::new();
    let id = open(&setup);
    let market = setup.market.market(&id);
    assert_eq!(market.creator, setup.resolver);
    assert_eq!(market.trading_ends_at, START + TWO_DAYS - DAY / 2);
    assert_eq!(setup.market.source(&id), Source::Event(question(&setup)));
    let forecast = setup.market.forecast(&id);
    assert_eq!((forecast.first_edge, forecast.step), (0, 0));
    assert_eq!(forecast.chances, Vec::from_array(&setup.env, WEIGHTS.map(|weight| weight * 100_000)));

    setup.env.set_auths(&[]);
    let weights = Vec::from_slice(&setup.env, &WEIGHTS);
    let closes_at = START + TWO_DAYS;
    let refused =
        setup.market.try_create_event_market(&question(&setup), &weights, &(2_000 * ONE), &closes_at);
    assert!(refused.is_err());
}

#[test]
fn opening_refuses_a_question_without_a_clear_text() {
    let setup = Setup::new();
    let refused = Some(Error::QuestionInvalid);
    assert_eq!(try_open(&setup, &question(&setup), &WEIGHTS[..4]), refused);
    let empty = String::from_str(&setup.env, "");
    assert_eq!(try_open(&setup, &EventSource { unit: empty.clone(), ..question(&setup) }, &WEIGHTS), refused);
    assert_eq!(try_open(&setup, &EventSource { page: empty.clone(), ..question(&setup) }, &WEIGHTS), refused);
    let mut unnamed = question(&setup);
    unnamed.labels.set(3, empty);
    assert_eq!(try_open(&setup, &unnamed, &WEIGHTS), refused);

    let many = |count: usize| {
        let label = String::from_str(&setup.env, "range");
        EventSource {
            labels: Vec::from_iter(&setup.env, (0..count).map(|_| label.clone())),
            ..question(&setup)
        }
    };
    assert_eq!(try_open(&setup, &many(65), &[1; 65]), Some(Error::ChancesInvalid));
    assert_eq!(try_open(&setup, &many(64), &[1; 64]), None);
}

#[test]
fn the_winning_range_pays_one_dollar_a_share() {
    let setup = Setup::new();
    let id = open(&setup);
    let (right, wrong) = (setup.trader(), setup.trader());
    setup.trade(id, &right, &[(1, 2, 100 * ONE)]);
    setup.trade(id, &wrong, &[(3, 4, 100 * ONE)]);
    setup.set_time(START + TWO_DAYS);
    setup.market.settle_event(&id, &2);
    assert_eq!(setup.market.claim(&id, &right), 100 * ONE);
    assert_eq!(setup.market.claim(&id, &wrong), 0);
    setup.market.withdraw_pool(&id);
    assert_eq!(setup.usdc.balance(&setup.market.address), 0);
}

#[test]
fn the_resolver_can_only_name_a_saved_range_once_after_the_close() {
    let setup = Setup::new();
    let id = open(&setup);
    assert_eq!(setup.market.try_settle_event(&id, &2).unwrap_err().unwrap(), Error::NotClosed);
    setup.set_time(START + TWO_DAYS);
    assert_eq!(setup.market.try_settle_event(&id, &5).unwrap_err().unwrap(), Error::RangeNotFound);
    setup.env.set_auths(&[]);
    assert!(setup.market.try_settle_event(&id, &2).is_err());
    setup.env.mock_all_auths();
    setup.market.settle_event(&id, &2);
    assert_eq!(setup.market.try_settle_event(&id, &3).unwrap_err().unwrap(), Error::AlreadyFinished);
    assert_eq!(setup.market.try_void(&id).unwrap_err().unwrap(), Error::AlreadyFinished);
}

#[test]
fn each_kind_of_market_has_its_own_way_to_settle() {
    let setup = Setup::new();
    let event = open(&setup);
    let price = setup.open(1_000 * ONE, &WEIGHTS, HALF_HOUR);
    setup.set_time(START + TWO_DAYS);
    assert_eq!(setup.market.try_settle(&event).unwrap_err().unwrap(), Error::WrongKindOfMarket);
    assert_eq!(setup.market.try_settle_event(&price, &0).unwrap_err().unwrap(), Error::WrongKindOfMarket);
}

#[test]
fn anyone_can_refund_a_question_without_a_result_after_three_weeks() {
    let setup = Setup::new();
    let (cancelled, forgotten) = (open(&setup), open(&setup));
    let trader = setup.trader();
    let start = setup.usdc.balance(&trader);
    setup.trade(forgotten, &trader, &[(2, 2, 300 * ONE)]);

    setup.set_time(START + TWO_DAYS);
    setup.market.void(&cancelled);
    assert_eq!(setup.market.market(&cancelled).status, Status::Refunded);

    setup.env.set_auths(&[]);
    setup.set_time(START + TWO_DAYS + 21 * DAY - 1);
    assert!(setup.market.try_void(&forgotten).is_err());
    setup.set_time(START + TWO_DAYS + 21 * DAY);
    setup.market.void(&forgotten);
    setup.market.claim(&forgotten, &trader);
    assert_eq!(setup.usdc.balance(&trader), start);
}
