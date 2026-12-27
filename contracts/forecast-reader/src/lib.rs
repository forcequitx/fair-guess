//! An example of another contract that reads a Fair Guess forecast. A payroll app asks how many
//! dollars to set aside for a bill in pesos or reais, and only shows the plan. A trade can move a
//! forecast for a moment, so money must not depend on a single reading.
#![no_std]

use soroban_sdk::{contract, contractclient, contracterror, contractimpl, contracttype, Address, Env, Vec};

#[cfg(test)]
mod tests;

/// A chance of 100 percent, with the seven decimals of a forecast.
const CERTAIN: i128 = 10_000_000;
/// One peso per dollar, with the 14 decimals of a rate.
const ONE_PER_DOLLAR: i128 = 100_000_000_000_000;

/// The same fields as `Forecast` in the market contract.
#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Forecast {
    pub chances: Vec<u32>,
    pub first_edge: i128,
    pub step: i128,
    pub inverted: bool,
    pub closes_at: u64,
    pub status: u32,
    pub result: u32,
}

#[contractclient(name = "FairGuessClient")]
#[allow(dead_code)]
pub trait FairGuess {
    fn forecast(env: Env, market_id: u32) -> Forecast;
}

#[contracttype]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Plan {
    /// Dollars that are enough in 50 of 100 cases, if the forecast is right.
    pub likely: i128,
    /// Dollars that are enough in 85 of 100 cases, if the forecast is right.
    pub careful: i128,
}

#[contracterror]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum Error {
    /// The market does not follow units of a currency per dollar.
    NotACurrency = 1,
    /// The rate lies in the first or the last range, which have no end.
    ForecastTooWide = 2,
}

#[contract]
pub struct BillPlanner;

#[contractimpl]
impl BillPlanner {
    /// `bill` is an amount in the market's currency. The plan has the same number of decimals.
    pub fn plan(env: Env, fair_guess: Address, market_id: u32, bill: i128) -> Result<Plan, Error> {
        let forecast = FairGuessClient::new(&env, &fair_guess).forecast(&market_id);
        if !forecast.inverted {
            return Err(Error::NotACurrency);
        }
        // The fewer pesos a dollar buys, the more dollars the bill costs.
        let dollars = |below: i128| Ok(bill * ONE_PER_DOLLAR / rate_with(&forecast, below)?);
        Ok(Plan { likely: dollars(CERTAIN / 2)?, careful: dollars(CERTAIN * 15 / 100)? })
    }
}

/// The rate that the result is below with the chance `below`.
fn rate_with(forecast: &Forecast, below: i128) -> Result<i128, Error> {
    let last = forecast.chances.len() - 1;
    let mut passed = 0;
    for (range, chance) in (0..).zip(forecast.chances.iter()) {
        let chance = chance as i128;
        if passed + chance >= below {
            if range == 0 || range == last {
                break;
            }
            let lower_edge = forecast.first_edge + (range as i128 - 1) * forecast.step;
            return Ok(lower_edge + forecast.step * (below - passed) / chance);
        }
        passed += chance;
    }
    Err(Error::ForecastTooWide)
}
