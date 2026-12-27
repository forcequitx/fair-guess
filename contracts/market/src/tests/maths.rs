use std::vec::Vec;

use soroban_sdk::{Env, Vec as HostVec};

use super::{bell, Random, ONE};
use crate::fixed::{exp_neg, neg_ln, EXPONENT_BITS, ONE as WHOLE};
use crate::pool::{rounded, Pool};
use crate::{Error, Order};

fn to_f64(value: u128) -> f64 {
    value as f64 / WHOLE as f64
}

#[test]
fn exponential_matches_floating_point() {
    let mut random = Random(1);
    for _ in 0..20_000 {
        let y = random.between(0.0, 43.9);
        let raw = (y * (1u64 << EXPONENT_BITS) as f64) as u128;
        assert!((to_f64(exp_neg(raw)) - (-y).exp()).abs() < 1e-14);
    }
    assert_eq!(exp_neg(0), WHOLE);
}

#[test]
fn logarithm_matches_floating_point() {
    let mut random = Random(2);
    for _ in 0..20_000 {
        let y = 10f64.powf(random.between(-6.0, 0.0));
        let raw = (y * WHOLE as f64) as u128;
        assert!((to_f64(neg_ln(raw)) + to_f64(raw).ln()).abs() < 1e-14, "{y}");
    }
    assert_eq!(neg_ln(WHOLE), 0);
    assert!(neg_ln(WHOLE - 1) <= 2);
    assert!((to_f64(neg_ln(WHOLE / 2)) - std::f64::consts::LN_2).abs() < 1e-15);
}

/// The same pool in ordinary floating point: `dᵢ` shares of each range cost `b · ln(Σ pᵢ · e^(dᵢ / b))`.
struct Exact {
    chances: Vec<f64>,
    depth: f64,
}

impl Exact {
    fn fill(&mut self, order: &Order) -> f64 {
        let factor = (order.shares as f64 / self.depth).exp();
        let mut total = 0.0;
        for (i, chance) in self.chances.iter_mut().enumerate() {
            if (order.first as usize..=order.last as usize).contains(&i) {
                *chance *= factor;
            }
            total += *chance;
        }
        self.chances.iter_mut().for_each(|chance| *chance /= total);
        self.depth * total.ln()
    }
}

fn open(env: &Env, weights: &[u32], backing: i128) -> Pool {
    Pool::open(&HostVec::from_slice(env, weights), backing).unwrap()
}

#[test]
fn orders_cost_what_the_formula_says() {
    let env = Env::default();
    let mut random = Random(3);
    for _ in 0..200 {
        env.cost_estimate().budget().reset_unlimited();
        let count = 2 + random.below(63) as usize;
        let backing = 10f64.powf(random.between(2.0, 5.0));
        let width = count as f64 * random.between(0.1, 0.4);
        let mut pool = open(&env, &bell(count, width), (backing * ONE as f64) as i128);
        let chances = pool.save(&env).iter().map(|chance| to_f64(chance.into())).collect();
        let mut exact = Exact { chances, depth: pool.depth() as f64 };
        for _ in 0..40 {
            let first = random.below(count as u64) as u32;
            let last = first + random.below(count as u64 - first as u64) as u32;
            let shares = (pool.depth() as f64 * random.between(-1.0, 1.0)) as i128;
            let order = Order { first, last, shares };
            let expected = exact.fill(&order);
            let found = pool.fill(&order).unwrap();
            assert!((found as f64 - expected).abs() < 3.0, "{found} for {expected}");
        }
        let sum: u128 = pool.save(&env).iter().map(u128::from).sum();
        assert_eq!(sum, WHOLE);
    }
}

#[test]
fn opening_chances_follow_the_weights() {
    let env = Env::default();
    let pool = open(&env, &[1, 2, 1], 1_000 * ONE);
    let chances = pool.save(&env);
    assert_eq!(rounded(&env, &chances), HostVec::from_array(&env, [2_500_000, 5_000_000, 2_500_000]));
    // 1,000 dollars / ln(4)
    assert_eq!(pool.depth() / ONE, 721);

    let refused = |weights: &[u32]| Pool::open(&HostVec::from_slice(&env, weights), ONE).err();
    assert_eq!(refused(&[]), Some(Error::ChancesInvalid));
    assert_eq!(refused(&[5]), Some(Error::ChancesInvalid));
    assert_eq!(refused(&[0, 0]), Some(Error::ChancesInvalid));
    assert_eq!(refused(&[1, 0, 1]), Some(Error::ChancesInvalid));
    assert_eq!(refused(&[1, 20_000]), Some(Error::ChancesInvalid));
    assert_eq!(refused(&[1; 65]), Some(Error::ChancesInvalid));
    assert_eq!(refused(&[1; 64]), None);
}

#[test]
fn a_share_of_every_range_is_worth_one_dollar() {
    let env = Env::default();
    let mut pool = open(&env, &bell(9, 2.0), 1_000 * ONE);
    let before = pool.save(&env);
    assert_eq!(pool.fill(&Order { first: 0, last: 8, shares: 25 * ONE }), Ok(25 * ONE));
    assert_eq!(pool.fill(&Order { first: 0, last: 8, shares: -25 * ONE }), Ok(-25 * ONE));
    assert_eq!(pool.save(&env), before);
}

#[test]
fn buying_and_selling_back_never_earns() {
    let env = Env::default();
    let mut random = Random(4);
    let mut pool = open(&env, &bell(20, 4.0), 5_000 * ONE);
    env.cost_estimate().budget().reset_unlimited();
    for _ in 0..5_000 {
        let first = random.below(20) as u32;
        let last = first + random.below(20 - first as u64) as u32;
        let shares = (10f64.powf(random.between(0.0, 10.0))) as i128;
        let paid = pool.fill(&Order { first, last, shares }).unwrap();
        let returned = -pool.fill(&Order { first, last, shares: -shares }).unwrap();
        assert!(returned <= paid, "{returned} back for {paid}");
    }
}

#[test]
fn orders_outside_the_market_or_the_maths_are_refused() {
    let env = Env::default();
    let mut pool = open(&env, &bell(9, 2.0), 1_000 * ONE);
    let mut fill = |first, last, shares| pool.fill(&Order { first, last, shares }).err();
    assert_eq!(fill(3, 2, ONE), Some(Error::OrderInvalid));
    assert_eq!(fill(0, 9, ONE), Some(Error::OrderInvalid));
    assert_eq!(fill(0, 0, 0), Some(Error::OrderInvalid));
    assert_eq!(fill(0, 0, i128::MIN), Some(Error::OrderInvalid));
    for shares in [i128::MAX, -i128::MAX, 1_000_000 * ONE, -1_000_000 * ONE] {
        assert_eq!(fill(0, 8, shares), Some(Error::ForecastLimit));
        assert_eq!(fill(4, 5, shares), Some(Error::ForecastLimit));
    }
    assert_eq!(fill(4, 4, 5_000 * ONE), Some(Error::ForecastLimit));
}
