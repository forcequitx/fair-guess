import { REPOSITORY_URL, SITE } from "@/lib/site";
import { CONTRACT_ID, KEEPER_ADDRESS } from "@/lib/stellar/config";

/** The code of the documentation. The peso market stays open for a month, and readers put in their own number. */

const EXAMPLE_ID = 21;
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
  --source-account ${KEEPER_ADDRESS} \\
  --send=no \\
  --id ${CONTRACT_ID} \\
  -- forecast --market_id ${EXAMPLE_ID}`;

export const READ_WITH_API = `# The chances of all ranges are in "chances", from 0 to 1
curl "${API_URL}/markets/${EXAMPLE_ID}"`;

export const KIT_INSTALL = `git clone ${REPOSITORY_URL}.git
cd fair-guess
npx --yes pnpm@10 install --filter @fair-guess/kit

# Your own project, next to the repository
cd ..
mkdir my-app
cd my-app
npm init -y
npm pkg set type=module
npm install ../fair-guess/packages/kit`;

export const KIT_SETUP = `import { PUBLIC_RPC_URL } from "@fair-guess/kit/addresses";
import { connect } from "@fair-guess/kit/network";

export const CONTRACT_ID = "${CONTRACT_ID}";
export const chain = connect(CONTRACT_ID, PUBLIC_RPC_URL);`;

export const KIT_READ = `import { stageOf } from "@fair-guess/kit/market";
import { readMarkets, readPositions } from "@fair-guess/kit/read";
import { chain } from "./chain.ts";

const now = Math.floor(Date.now() / 1000);
const markets = await readMarkets(chain, [${EXAMPLE_ID}, 22, 23]);
const open = markets.filter((market) => stageOf(market, now) === "open");

// What one account has in market ${EXAMPLE_ID}, or null
const [position] = await readPositions(chain, [{ marketId: ${EXAMPLE_ID}, trader: "G..." }]);`;

export const KIT_ESTIMATE = `import { readMarkets } from "@fair-guess/kit/read";
import { buy, situationOf } from "@fair-guess/kit/trade";
import { chain } from "./chain.ts";

const now = Math.floor(Date.now() / 1000);
const [market] = await readMarkets(chain, [${EXAMPLE_ID}]);
if (!market) throw new Error("This market does not exist");

// $50 on the ranges 4 to 8, counted from 0. The fee is included.
const estimate = buy(situationOf(market, null, now), [4, 5, 6, 7, 8], 50);

estimate.shares[4]; // shares bought of each range
estimate.fee; // in dollars
estimate.chances; // the whole forecast after the trade`;

export const KIT_SEND = `import { trade } from "@fair-guess/kit/operation";
import { readMarkets } from "@fair-guess/kit/read";
import { send } from "@fair-guess/kit/send";
import { buy, costLimit, situationOf } from "@fair-guess/kit/trade";
import { toUnits } from "@fair-guess/kit/units";
import { chain, CONTRACT_ID } from "./chain.ts";

const now = Math.floor(Date.now() / 1000);
const [market] = await readMarkets(chain, [${EXAMPLE_ID}]);
if (!market) throw new Error("This market does not exist");
const estimate = buy(situationOf(market, null, now), [4, 5, 6, 7, 8], 50);

// The app supplies the connected wallet and its address

const sent = await send(chain, {
  source: address,
  operations: [
    trade(CONTRACT_ID, {
      marketId: market.id,
      trader: address,
      orders: estimate.orders,
      maxCost: toUnits(costLimit(market, estimate.orders, estimate.cost, now)),
      expiresAt: now + 120,
    }),
  ],
  sign: (transaction) => wallet.sign(transaction),
});

if (sent.ok) console.log(sent.value.hash);
else console.error(sent.error.kind);`;

export const KIT_CREATE = `import { readLatestRate } from "@fair-guess/kit/feed";
import { createPriceMarkets } from "@fair-guess/kit/operation";
import { COINS, usualSpread } from "@fair-guess/kit/price-asset";
import { PRICE_INTERVAL } from "@fair-guess/kit/price-market";
import { openingAround } from "@fair-guess/kit/ranges";
import { send } from "@fair-guess/kit/send";
import { toUnits } from "@fair-guess/kit/units";
import { chain, CONTRACT_ID } from "./chain.ts";

const day = 24 * 60 * 60;
const now = Math.floor(Date.now() / 1000);
const [bitcoin] = COINS;
const latest = await readLatestRate(chain, bitcoin);
if (!latest) throw new Error("Reflector has no price");

const { feed, asset, inverted } = bitcoin;
const spread = (latest.rate * usualSpread(bitcoin, day)) / 100;

// The app supplies the connected wallet and its address

const sent = await send(chain, {
  source: address,
  operations: [
    createPriceMarkets(CONTRACT_ID, address, [
      {
        feed,
        asset,
        inverted,
        ...openingAround(latest.rate, spread),
        backing: toUnits(500),
        closesAt: Math.ceil((now + day) / PRICE_INTERVAL) * PRICE_INTERVAL,
      },
    ]),
  ],
  sign: (transaction) => wallet.sign(transaction),
});

if (sent.ok) console.log(sent.value.value); // the numbers of the new markets, here one
else console.error(sent.error.kind);`;

export const KIT_BILL = `import { planBill } from "@fair-guess/kit/bill";
import { readMarkets } from "@fair-guess/kit/read";
import { situationOf } from "@fair-guess/kit/trade";
import { chain } from "./chain.ts";

const now = Math.floor(Date.now() / 1000);
const [market] = await readMarkets(chain, [${EXAMPLE_ID}]);
if (!market) throw new Error("This market does not exist");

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
    "id": ${EXAMPLE_ID},
    "change": 1190,
    "source": {
      "kind": "price",
      "feed": "currencies",
      "asset": "MXN",
      "inverted": true,
      "opening_rate": 19.93641888733152,
      "first_edge": 18,
      "step": 0.25
    },
    "creator": "GDMGSETF5TM7UULC27LXQGLGSFN5XYKTD2M53BW6PX5P6BT23G2C2BNS",
    "chances": [0.04493465, 0.04434098, 0.05849743, "..."],
    "backing": "50000000000",
    "opening_depth": 863.9484259,
    "opened_at": 1798287125,
    "trading_ends_at": 1800231932,
    "closes_at": 1800880200,
    "vault": "55050011015",
    "volume": "5000010905",
    "trades": 2,
    "traders": 2,
    "unpaid_positions": 2,
    "status": "open",
    "result": 0,
    "closing_rate": 0
  },
  "rates": [{ "feed": "currencies", "asset": "MXN", "price": 0.0502200734808, "time": 1798440300 }]
}`;

const EXAMPLE_CREATOR = "GB63GJN53B3BBSE6YQWFGSPHROIRF5MZSUQPF3HXDOMXKRJZTGUJI4GL";

export const API_CREATED_REQUEST = `curl "${API_URL}/creators/${EXAMPLE_CREATOR}/markets?limit=1"`;

export const API_CREATED = `{
  "change": 1284,
  "next": null,
  "markets": [
    {
      "market": {
        "id": 427,
        "creator": "${EXAMPLE_CREATOR}",
        "backing": "2000000000",
        "vault": "0",
        "traders": 2,
        "unpaid_positions": 0,
        "status": "settled",
        "...": "..."
      },
      "pool_return": {
        "amount": "2274708636",
        "hash": "86d8b73d68b5bd81abbace8c43caa3c45dbd8255103b44a14764ecd88faa6c3b"
      }
    }
  ]
}`;

export const API_STREAM = `const { change, markets } = await fetch("${API_URL}/markets").then((answer) => answer.json());

const stream = new EventSource(\`${API_URL}/stream?since=\${change}\`);

stream.onmessage = ({ data, lastEventId }) => {
  const { markets, traders, rates } = JSON.parse(data);
  // lastEventId is the new change
};`;

export const API_STREAM_ANSWER = `{
  "markets": [{ "id": ${EXAMPLE_ID}, "change": 1285, "chances": [0.0449, 0.0443, "..."], "...": "..." }],
  "traders": ["GCYDASXL47KNTZLVQ2VVFOK547BQOQAVJZ7CBEQUG35HQ4CBJVVJKOBK"],
  "rates": []
}`;

export const API_EVENTS = `{
  "events": [
    {
      "id": "0027845131973521408-0000000002",
      "market_id": ${EXAMPLE_ID},
      "type": "traded",
      "time": 1798439661,
      "hash": "d7362bc9c11e00bfb03c613f601223f9188b3d3353d95924ed9441c8191687d6",
      "trader": "GCYDASXL47KNTZLVQ2VVFOK547BQOQAVJZ7CBEQUG35HQ4CBJVVJKOBK",
      "chances": [0.0449, 0.0443, 0.0585, "..."],
      "orders": [{ "first": 4, "last": 8, "shares": 9.6800673 }],
      "amount": "50000003"
    }
  ],
  "next": "0027845131973521408-0000000002"
}`;

export const API_NEXT_PAGE = `curl "${API_URL}/trades?limit=50&before=0027845131973521408-0000000002"`;

export const API_PROBLEM = `{
  "type": "about:blank",
  "status": 400,
  "title": "The page settings are not valid.",
  "requestId": "8f1df473-f74a-4007-b8e4-0dd1d8647a15"
}`;

export const QUOTE_WITH_CLI = `# 10 shares of each range from 4 to 8. Shares have seven decimals.
stellar contract invoke \\
  --network testnet \\
  --source-account ${KEEPER_ADDRESS} \\
  --send=no \\
  --id ${CONTRACT_ID} \\
  -- quote --market_id ${EXAMPLE_ID} \\
  --orders '[{"first":4,"last":8,"shares":"100000000"}]'`;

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
