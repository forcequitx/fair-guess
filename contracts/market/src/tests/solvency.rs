//! Random markets with many traders. The vault must cover every position at every result.

use std::vec::Vec;

use super::{bell, Random, Setup, ENOUGH, HALF_HOUR, ONE, OPENING_PRICE, WEEK};
use crate::trading::{payout, refund};
use crate::Error;

fn run_markets(seed: u64, markets: usize) {
    let mut random = Random(seed);
    for number in 0..markets {
        let setup = Setup::new();
        let count = [2, 7, 24, 64][random.below(4) as usize];
        let backing = [100, 1_000, 5_000][random.below(3) as usize] * ONE;
        let duration = [HALF_HOUR, WEEK][random.below(2) as usize];
        let id = setup.open(backing, &bell(count, count as f64 / 8.0), duration);
        let opened = setup.market.market(&id);

        let traders: Vec<_> = (0..4).map(|_| setup.trader()).collect();
        let trades = 4 + random.below(60);
        let step = (opened.trading_ends_at - opened.opened_at - 1) / trades;
        // Half of the markets have one range that everybody buys, which is the pool's worst case.
        let favorite = (random.below(2) == 0).then(|| random.below(count as u64) as u32);
        let mut accepted = 0;
        for _ in 0..trades {
            let trader = &traders[random.below(4) as usize];
            let depth = opened.opening_depth as f64;
            let mut orders = Vec::new();
            for _ in 0..=random.below(3) {
                let first = favorite.unwrap_or(random.below(count as u64) as u32);
                let last = favorite.unwrap_or(first + random.below(count as u64 - first as u64) as u32);
                let held = setup.market.position(&id, trader);
                let least = held.map_or(0, |position| {
                    (first..=last).map(|i| position.shares.get(i).unwrap()).min().unwrap()
                });
                let sells = favorite.is_none() && least > 0 && random.below(2) == 0;
                let shares = if sells {
                    -((least as f64 * random.between(0.1, 1.0)) as i128)
                } else {
                    (depth * 10f64.powf(random.between(-3.0, 0.5))) as i128
                };
                orders.push((first, last, shares));
            }
            match setup.market.try_trade(&id, trader, &setup.orders(&orders), &ENOUGH, &u64::MAX) {
                Ok(_) => accepted += 1,
                Err(Ok(
                    Error::TradeTooSmall
                    | Error::ForecastLimit
                    | Error::NotEnoughShares
                    | Error::OrderInvalid,
                )) => {}
                Err(other) => panic!("seed {seed} market {number}: {other:?}"),
            }
            setup.set_time(setup.now() + random.below(step + 1));
        }
        assert!(accepted > 0);

        let market = setup.market.market(&id);
        let positions: Vec<_> = traders.iter().filter_map(|t| setup.market.position(&id, t)).collect();
        let refunds: i128 = positions.iter().map(refund).sum();
        assert_eq!(market.vault, backing + refunds);
        assert_eq!(setup.usdc.balance(&setup.market.address), market.vault);
        assert_eq!(market.traders as usize, positions.len());
        for result in 0..count as u32 {
            let owed: i128 = positions.iter().map(|position| payout(position, result)).sum();
            assert!(owed <= market.vault, "seed {seed} market {number}: owes {owed} of {}", market.vault);
        }

        let change = random.between(-0.1, 0.1);
        setup.close_at(id, (OPENING_PRICE as f64 * (1.0 + change)) as i128, 12);
        setup.market.settle(&id);
        for trader in traders.iter().filter(|trader| setup.market.position(&id, trader).is_some()) {
            setup.market.claim(&id, trader);
        }
        if setup.market.market(&id).vault > 0 {
            setup.market.withdraw_pool(&id);
        }
        assert_eq!(setup.usdc.balance(&setup.market.address), 0);
    }
}

#[test]
fn the_vault_covers_every_result_1() {
    run_markets(11, 60);
}

#[test]
fn the_vault_covers_every_result_2() {
    run_markets(12, 60);
}

#[test]
fn the_vault_covers_every_result_3() {
    run_markets(13, 60);
}

#[test]
fn the_vault_covers_every_result_4() {
    run_markets(14, 60);
}

/// Somebody buys the least likely range until the pool refuses, and then it wins.
#[test]
fn the_vault_covers_the_largest_possible_loss() {
    for backing in [100 * ONE, 100_000 * ONE] {
        let setup = Setup::new();
        let id = setup.open(backing, &[1, 9_999], HALF_HOUR);
        let trader = setup.trader();
        let mut shares = 64 * setup.market.market(&id).opening_depth;
        while shares > ONE {
            let orders = setup.orders(&[(0, 0, shares)]);
            if setup.market.try_trade(&id, &trader, &orders, &ENOUGH, &u64::MAX).is_err() {
                shares /= 2;
            }
        }
        let position = setup.market.position(&id, &trader).unwrap();
        let owed = payout(&position, 0);
        assert!(owed - position.cost > backing * 97 / 100);
        assert!(owed <= setup.market.market(&id).vault);
    }
}
