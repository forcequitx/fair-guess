import { SITE } from "@/lib/site";
import { CONTRACT_ID } from "@/lib/stellar/config";

/** The code of the documentation. A market number is an example, so readers put in their own. */

const EXAMPLE_ID = 6;
const API_URL = new URL("/api", SITE.url).href;

export const READ_WITH_KIT = `import { PUBLIC_RPC_URL } from "@fair-guess/kit/addresses";
import { connect } from "@fair-guess/kit/network";
import { readMarketCount, readMarkets } from "@fair-guess/kit/read";

const chain = connect("${CONTRACT_ID}", PUBLIC_RPC_URL);

const newest = await readMarketCount(chain);
const [market] = await readMarkets(chain, [newest]);

// One chance for each range, from 0 to 1
console.log(market?.chances);`;

export const READ_WITH_CLI = `# Every range has a chance with seven decimals: 10000000 is 100%
stellar contract invoke \\
  --network testnet \\
  --source YOUR_KEY \\
  --send=no \\
  --id ${CONTRACT_ID} \\
  -- forecast --market_id ${EXAMPLE_ID}`;

export const READ_WITH_API = `# The chances of all ranges are in "chances", from 0 to 1
curl "${API_URL}/markets/${EXAMPLE_ID}"`;

export const KIT_SETUP = `import { PUBLIC_RPC_URL } from "@fair-guess/kit/addresses";
import { connect } from "@fair-guess/kit/network";

export const CONTRACT_ID = "${CONTRACT_ID}";
export const chain = connect(CONTRACT_ID, PUBLIC_RPC_URL);`;

export const KIT_READ = `import { stageOf } from "@fair-guess/kit/market";
import { readMarkets, readPositions } from "@fair-guess/kit/read";

const now = Math.floor(Date.now() / 1000);
const markets = await readMarkets(chain, [6, 7, 8]);
const open = markets.filter((market) => stageOf(market, now) === "open");

// What one account has in market 6, or null
const [position] = await readPositions(chain, [{ marketId: 6, trader: "G..." }]);`;

export const KIT_ESTIMATE = `import { buy, costLimit, situationOf } from "@fair-guess/kit/trade";

const [market] = await readMarkets(chain, [6]);
if (!market) throw new Error("This market does not exist");

// $50 on the ranges 14 to 19, counted from 0. The fee is included.
const estimate = buy(situationOf(market, null, now), [14, 15, 16, 17, 18, 19], 50);

estimate.shares[14]; // shares bought of each range
estimate.fee; // in dollars
estimate.chances; // the whole forecast after the trade`;

export const KIT_SEND = `import { trade } from "@fair-guess/kit/operation";
import { send } from "@fair-guess/kit/send";
import { toUnits } from "@fair-guess/kit/units";

const sent = await send(chain, {
  source: address,
  operations: [
    trade(CONTRACT_ID, {
      marketId: market.id,
      trader: address,
      orders: estimate.orders,
      maxCost: toUnits(costLimit(estimate.cost)),
      expiresAt: now + 120,
    }),
  ],
  sign: (transaction) => wallet.sign(transaction),
});

if (sent.ok) console.log(sent.value.hash);
else console.error(sent.error.kind);`;

export const KIT_BILL = `import { planBill } from "@fair-guess/kit/bill";

// The market must follow a currency, such as pesos per dollar
if (market.source.kind === "price" && market.source.inverted) {
  const plan = planBill(situationOf(market, null, now), market.source, 400_000, 500);
  plan?.mostCost; // the most the bill can cost, protection included
  plan?.lowestRate; // as long as the rate ends here or higher
}`;

export const API_REQUEST = `curl "${API_URL}/markets/${EXAMPLE_ID}"`;

export const API_ANSWER = `{
  "change": 1284,
  "market": {
    "id": 6,
    "change": 1190,
    "source": {
      "kind": "price",
      "feed": "crypto",
      "asset": "ETH",
      "inverted": false,
      "opening_rate": 1574.813636997044,
      "first_edge": 1420,
      "step": 20
    },
    "creator": "GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS",
    "chances": [0.00499399, 0.00713298, 0.01346096, "..."],
    "backing": "20000000000",
    "opening_depth": 344.3241874,
    "opened_at": 1798287095,
    "trading_ends_at": 1798364874,
    "closes_at": 1798390800,
    "vault": "20000000000",
    "volume": "0",
    "trades": 0,
    "traders": 0,
    "unpaid_positions": 0,
    "status": "open",
    "result": 0,
    "closing_rate": 0
  },
  "rates": [{ "feed": "crypto", "asset": "ETH", "price": 1579.3870295863107, "time": 1798318200 }]
}`;

export const API_STREAM = `const { change, markets } = await fetch("${API_URL}/markets").then((answer) => answer.json());

const stream = new EventSource(\`${API_URL}/stream?since=\${change}\`);

stream.onmessage = ({ data, lastEventId }) => {
  const { markets, traders, rates } = JSON.parse(data);
  // lastEventId is the new change
};`;

export const API_STREAM_ANSWER = `{
  "markets": [{ "id": 6, "change": 1285, "chances": [0.0048, 0.0069, "..."], "...": "..." }],
  "traders": ["GASGS5R6RBAO3SIMXL5VET2QO7YPQ37SUCRNM4ZS4DXSCPMVN2BQ24N2"],
  "rates": []
}`;

export const API_EVENTS = `{
  "events": [
    {
      "id": "0027696315651649536-0000000001",
      "market_id": 6,
      "type": "traded",
      "time": 1798266415,
      "hash": "f0d635916e1def5844360c95e7ec67734f480b48098dce82aeaa39273a9ef432",
      "trader": "GASGS5R6RBAO3SIMXL5VET2QO7YPQ37SUCRNM4ZS4DXSCPMVN2BQ24N2",
      "chances": [0.0016, 0.0016, 0.0021, "..."],
      "orders": [{ "first": 14, "last": 19, "shares": -14.95 }],
      "amount": "-98784536"
    }
  ],
  "next": "0027696315651649536-0000000001"
}`;

export const API_NEXT_PAGE = `curl "${API_URL}/trades?limit=50&before=0027696315651649536-0000000001"`;

export const API_PROBLEM = `{
  "type": "about:blank",
  "status": 400,
  "title": "The page settings are not valid.",
  "requestId": "8f1df473-f74a-4007-b8e4-0dd1d8647a15"
}`;

export const QUOTE_WITH_CLI = `# 10 shares of each range from 14 to 19. Shares have seven decimals.
stellar contract invoke \\
  --network testnet \\
  --source YOUR_KEY \\
  --send=no \\
  --id ${CONTRACT_ID} \\
  -- quote --market_id ${EXAMPLE_ID} \\
  --orders '[{"first":14,"last":19,"shares":"100000000"}]'`;

export const FORECAST_CLIENT = `use soroban_sdk::{contractclient, contracttype, Env, Vec};

#[contracttype]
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
pub trait FairGuess {
    fn forecast(env: Env, market_id: u32) -> Forecast;
}`;

export const FORECAST_CALL = `let forecast = FairGuessClient::new(&env, &fair_guess).forecast(&market_id);

// The chance that the result is below range 10
let below: u32 = forecast.chances.iter().take(10).sum();`;
