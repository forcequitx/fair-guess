use soroban_sdk::{contract, contractimpl, Env, Vec};

use super::*;

const ONE: i128 = 10_000_000;

/// Market 1 forecasts pesos per dollar from 19 to 21. Market 2 is an event. In market 3 the lowest
/// range is too likely to plan with.
#[contract]
struct TestMarket;

#[contractimpl]
impl TestMarket {
    pub fn forecast(env: Env, market_id: u32) -> Forecast {
        let chances = if market_id == 3 {
            [4_000_000, 2_000_000, 2_000_000, 2_000_000]
        } else {
            [1_000_000, 2_000_000, 4_000_000, 3_000_000]
        };
        Forecast {
            chances: Vec::from_array(&env, chances),
            first_edge: 19 * ONE_PER_DOLLAR,
            step: ONE_PER_DOLLAR,
            inverted: market_id != 2,
            closes_at: 0,
            status: 0,
            result: 0,
        }
    }
}

#[test]
fn plans_a_bill_from_the_forecast() {
    let env = Env::default();
    let market = env.register(TestMarket, ());
    let planner = BillPlannerClient::new(&env, &env.register(BillPlanner, ()));

    // 50 of 100 cases lie below 20.5 pesos, and 15 of 100 below 19.25.
    let plan = planner.plan(&market, &1, &(400_000 * ONE));
    assert_eq!(plan.likely / ONE, 19_512);
    assert_eq!(plan.careful / ONE, 20_779);
    assert_eq!(planner.try_plan(&market, &2, &ONE), Err(Ok(Error::NotACurrency)));
    assert_eq!(planner.try_plan(&market, &3, &ONE), Err(Ok(Error::ForecastTooWide)));
}
