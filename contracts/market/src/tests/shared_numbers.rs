use std::vec::Vec;

use soroban_sdk::Address;

use super::{Setup, START};

/// The TypeScript kit checks its own maths against the same file.
const TRADES: &str = include_str!("../../shared/trades.csv");

/// Each line is one trade of the market's only trader. A new market number starts a new market.
/// The weights are separated by spaces, and so are the orders, written as first:last:shares.
#[test]
fn trades_cost_what_the_shared_file_says() {
    let mut open: Option<(&str, Setup, u32, Address)> = None;
    let (mut expected, mut found) = (Vec::new(), Vec::new());
    for line in TRADES.lines().skip(1) {
        let cells: Vec<&str> = line.split(',').collect();
        let [market, backing, weights, duration, after, orders, fee, cost, payment] = cells[..] else {
            panic!("a line needs 9 cells: {line}");
        };
        let number = |cell: &str| cell.parse::<i128>().unwrap();
        if open.as_ref().is_none_or(|(name, ..)| *name != market) {
            let setup = Setup::new();
            let weights: Vec<u32> = weights.split(' ').map(|weight| weight.parse().unwrap()).collect();
            let id = setup.open(number(backing), &weights, number(duration) as u64);
            let trader = setup.trader();
            open = Some((market, setup, id, trader));
        }
        let (_, setup, id, trader) = open.as_ref().unwrap();
        setup.set_time(START + number(after) as u64);
        let orders: Vec<(u32, u32, i128)> = orders
            .split(' ')
            .map(|order| {
                let parts: Vec<i128> = order.split(':').map(number).collect();
                (parts[0] as u32, parts[1] as u32, parts[2])
            })
            .collect();
        let quote = setup.trade(*id, trader, &orders);
        found.push([quote.fee, quote.cost, quote.payment]);
        expected.push([fee, cost, payment].map(number));
    }
    assert_eq!(found, expected);
}
