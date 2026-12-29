//! The pool that prices every range of a market together: a logarithmic market scoring rule (LMSR).
//! The price of a share is the chance of its range, so buying one range makes all the others cheaper.
//! The depth never grows, so the pool can never owe more than its backing and the traders' money.

use soroban_sdk::{Env, Vec};

use crate::errors::Error;
use crate::fixed::{exp_neg, mul, neg_ln, EXPONENT_BITS, MAX_EXPONENT, ONE};
use crate::types::{Order, UNITS_PER_ONE};

pub const MAX_RANGES: usize = 64;

/// No trade may push a range below one in a million. Under that, rounding would start to matter.
const MIN_CHANCE: u128 = ONE / 1_000_000;
/// A lower opening chance would leave the pool too thin for its backing.
const MIN_OPENING_CHANCE: u128 = ONE / 10_000;

pub struct Pool {
    chances: [u128; MAX_RANGES],
    count: usize,
    /// Money units. The deeper the pool, the less a trade of the same size moves the forecast.
    depth: i128,
}

impl Pool {
    /// The chances are in proportion to `weights`. The depth is the largest that the backing can cover
    /// when the least likely range wins.
    pub fn open(weights: &Vec<u32>, backing: i128) -> Result<Pool, Error> {
        let count = weights.len() as usize;
        let total: u128 = weights.iter().map(u128::from).sum();
        if !(2..=MAX_RANGES).contains(&count) || total == 0 {
            return Err(Error::ChancesInvalid);
        }
        let mut chances = [0; MAX_RANGES];
        for (chance, weight) in chances.iter_mut().zip(weights.iter()) {
            *chance = weight as u128 * ONE / total;
        }
        let mut pool = Pool { chances, count, depth: 0 };
        let lowest = pool.lowest_chance();
        if lowest < MIN_OPENING_CHANCE {
            return Err(Error::ChancesInvalid);
        }
        pool.add_rest_to_highest();
        pool.depth = (backing as u128 * ONE / neg_ln(lowest)) as i128;
        Ok(pool)
    }

    pub fn load(saved: &Vec<u64>, depth: i128) -> Pool {
        let mut chances = [0; MAX_RANGES];
        for (chance, saved) in chances.iter_mut().zip(saved.iter()) {
            *chance = saved.into();
        }
        Pool { chances, count: saved.len() as usize, depth }
    }

    pub fn save(&self, env: &Env) -> Vec<u64> {
        Vec::from_iter(env, self.chances[..self.count].iter().map(|chance| *chance as u64))
    }

    pub fn depth(&self) -> i128 {
        self.depth
    }

    /// Fills one order and returns what its shares are worth: positive for a purchase, negative for a
    /// sale. The result is rounded up by one unit. When a range moves between almost impossible and almost
    /// certain, the error of the maths can be larger, but it stays far below the fee.
    pub fn fill(&mut self, order: &Order) -> Result<i128, Error> {
        let (first, last) = (order.first as usize, order.last as usize);
        if first > last || last >= self.count || order.shares == 0 {
            return Err(Error::OrderInvalid);
        }
        let shares = order.shares.checked_abs().ok_or(Error::OrderInvalid)?;
        let limit = self.depth * MAX_EXPONENT;
        if first == 0 && last == self.count - 1 {
            // One of the ranges always wins, so a share of each is worth exactly one dollar.
            return if shares < limit { Ok(order.shares) } else { Err(Error::ForecastLimit) };
        }
        if shares >= limit {
            return Err(Error::ForecastLimit);
        }

        let factor = exp_neg(((shares << EXPONENT_BITS) / self.depth) as u128);
        let chance: u128 = self.chances[first..=last].iter().sum();
        // A purchase makes the other ranges less likely, and a sale the ordered ones.
        let is_purchase = order.shares > 0;
        let (steady, falling) = if is_purchase { (chance, ONE - chance) } else { (ONE - chance, chance) };
        // Rounded up, so that the new chances never add up to more than 1.
        let total = (steady + mul(falling, factor) + 1).min(ONE);
        let moved = ((self.depth as u128 * neg_ln(total)) / ONE) as i128;

        for (i, chance) in self.chances[..self.count].iter_mut().enumerate() {
            let is_ordered = (first..=last).contains(&i);
            let scale = if is_ordered == is_purchase { ONE } else { factor };
            *chance = *chance * scale / total;
        }
        if self.lowest_chance() < MIN_CHANCE {
            return Err(Error::ForecastLimit);
        }
        self.add_rest_to_highest();
        Ok(if is_purchase { shares - moved + 1 } else { 1 - moved })
    }

    fn lowest_chance(&self) -> u128 {
        self.chances[..self.count].iter().copied().min().unwrap_or(0)
    }

    /// Divisions round down. What they leave goes to the likeliest range, so the sum is always exactly 1.
    fn add_rest_to_highest(&mut self) {
        let chances = &mut self.chances[..self.count];
        let rest = ONE - chances.iter().sum::<u128>();
        if let Some(highest) = chances.iter_mut().max() {
            *highest += rest;
        }
    }
}

/// Chances as other contracts and the events see them: with seven decimals.
pub fn rounded(env: &Env, chances: &Vec<u64>) -> Vec<u32> {
    let round = |chance: u64| ((chance as u128 * UNITS_PER_ONE as u128 + ONE / 2) / ONE) as u32;
    Vec::from_iter(env, chances.iter().map(round))
}
