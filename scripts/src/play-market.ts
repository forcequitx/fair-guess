import { Address, Keypair, nativeToScVal, xdr } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { readLatestRate } from "@fair-guess/kit/feed";
import type { Market, Order } from "@fair-guess/kit/market";
import { connect } from "@fair-guess/kit/network";
import * as operation from "@fair-guess/kit/operation";
import { openingAround } from "@fair-guess/kit/ranges";
import { readMarkets, readPositions, readQuote } from "@fair-guess/kit/read";
import { buy, costLimit, sell, type Situation, situationOf } from "@fair-guess/kit/trade";
import { toNumber, toUnits } from "@fair-guess/kit/units";
import { contractAddress, readSettings, rpcUrl } from "@fair-guess/service-kit/settings";
import { openWallet, type Wallet } from "@fair-guess/service-kit/wallet";

import { contractRecords, sendRefused, settlingRecords } from "./send-refused.ts";

/** Plays one whole market on testnet with throwaway accounts, and sends five attacks that must fail. */

const { CONTRACT_ID, RPC_URL } = readSettings(v.object({ CONTRACT_ID: contractAddress, RPC_URL: rpcUrl }));
const chain = connect(CONTRACT_ID, RPC_URL);

const LUMENS = { feed: "crypto", asset: "XLM", inverted: false } as const;
const BACKING = 200;
/** How far the price usually moves in such a short time, as a part of 1. */
const SPREAD = 0.003;
const PRICE_INTERVAL = 300;
/** Trading stops five minutes before the close, and the trades and attacks need about two. */
const LEAST_DURATION = 10 * 60;
const SETTLE_ATTEMPTS = 20;

const steps: { step: string; hash: string }[] = [];
const now = () => Math.floor(Date.now() / 1000);

async function run(wallet: Wallet, step: string, call: operation.Operation): Promise<unknown> {
  const sent = await wallet.send(call);
  if (!sent.ok) throw new Error(`${step}: ${JSON.stringify(sent.error)}`);
  record(step, sent.value.hash);
  return sent.value.value;
}

/** A keeper of this contract does the same steps after the close, and the contract refuses the second one. */
async function runUnlessDone(wallet: Wallet, step: string, call: operation.Operation): Promise<void> {
  const sent = await wallet.send(call);
  if (sent.ok) return record(step, sent.value.hash);
  const { error } = sent;
  const isDone =
    error.kind === "failed" ||
    (error.kind === "refused" && (error.reason === "AlreadyFinished" || error.reason === "AlreadyPaid"));
  if (!isDone) throw new Error(`${step}: ${JSON.stringify(error)}`);
  console.log(`${step}: the keeper did it first`);
}

function record(step: string, hash: string): void {
  steps.push({ step, hash });
  console.log(`${step}: https://stellar.expert/explorer/testnet/tx/${hash}`);
}

async function market(id: number): Promise<Market> {
  const [found] = await readMarkets(chain, [id]);
  if (!found) throw new Error(`market ${id} does not exist`);
  return found;
}

async function trade(
  wallet: Wallet,
  step: string,
  id: number,
  plan: (situation: Situation) => { orders: Order[]; cost: number },
): Promise<void> {
  const key = { marketId: id, trader: wallet.address };
  const [found, [position]] = await Promise.all([market(id), readPositions(chain, [key])]);
  const { orders, cost } = plan(situationOf(found, position ?? null, now()));
  const quote = await readQuote(chain, id, wallet.address, orders);
  if (!quote.ok) throw new Error(`${step}: ${quote.error}`);
  console.log(`  estimated $${cost.toFixed(4)}, quoted $${toNumber(quote.value.cost).toFixed(4)}`);
  await run(
    wallet,
    step,
    operation.trade(CONTRACT_ID, {
      marketId: id,
      trader: wallet.address,
      orders,
      maxCost: toUnits(costLimit(toNumber(quote.value.cost))),
      expiresAt: now() + 120,
    }),
  );
}

const traderKey = Keypair.random();
const [creator, first, second] = [
  openWallet(chain, Keypair.random().secret()),
  openWallet(chain, traderKey.secret()),
  openWallet(chain, Keypair.random().secret()),
];
for (const wallet of [creator, first, second]) {
  if (!(await wallet.topUp())) throw new Error("Friendbot or the exchange did not answer. Try again.");
}

const latest = await readLatestRate(chain, LUMENS);
if (!latest) throw new Error("the feed has no price");
const closesAt = Math.ceil((now() + LEAST_DURATION) / PRICE_INTERVAL) * PRICE_INTERVAL;
const opening = openingAround(latest.rate, latest.rate * SPREAD);
const [id] = v.parse(
  v.tuple([v.number()]),
  await run(
    creator,
    "Open a market",
    operation.createPriceMarkets(CONTRACT_ID, creator.address, [
      { ...LUMENS, ...opening, backing: toUnits(BACKING), closesAt },
    ]),
  ),
);
const count = opening.weights.length;
const middle = Math.floor(count / 2);
const above = Array.from({ length: count - middle - 1 }, (_, i) => middle + 1 + i);
const everyRangeButHighest = Array.from({ length: count - 1 }, (_, i) => i);
await trade(first, "Buy the ranges above the middle", id, (situation) => buy(situation, above, 20));
await trade(second, "Buy every range but the highest", id, (situation) =>
  buy(situation, everyRangeButHighest, 20),
);
await trade(second, "Buy the middle range", id, (situation) => buy(situation, [middle], 15));
await trade(first, "Sell a part early", id, (situation) =>
  sell(situation, above, (situation.shares[middle + 1] ?? 0) / 2),
);

const shared = await contractRecords(chain);
const recordOf = (name: string, ...rest: xdr.ScVal[]) =>
  xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: Address.fromString(CONTRACT_ID).toScAddress(),
      key: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(name), xdr.ScVal.scvU32(id), ...rest]),
      durability: xdr.ContractDataDurability.persistent,
    }),
  );
const owner = Address.fromString(first.address).toScVal();
const readOnly = [...shared, recordOf("Market"), recordOf("Source"), recordOf("Position", owner)];

async function attack(step: string, name: string, args: xdr.ScVal[], footprint = readOnly): Promise<void> {
  const { hash, wasRefused } = await sendRefused(
    chain,
    traderKey,
    { name, args },
    { readOnly: footprint, readWrite: [] },
  );
  if (!wasRefused) throw new Error(`${step} was NOT refused`);
  record(`Refused: ${step}`, hash);
}

const tradeArgs = (order: Order, maxCost: number) => [
  xdr.ScVal.scvU32(id),
  owner,
  operation.orderList([order]),
  nativeToScVal(toUnits(maxCost), { type: "i128" }),
  nativeToScVal(BigInt(now() + 120), { type: "u64" }),
];
const middleOrder = (shares: number): Order => ({ first: middle, last: middle, shares });
await attack("settle before the close", "settle", [xdr.ScVal.scvU32(id)]);
await attack("sell shares that were never bought", "trade", tradeArgs({ first: 0, last: 0, shares: -50 }, 0));
await attack("buy below the price", "trade", tradeArgs(middleOrder(50), 1));
await attack("push a range to certainty", "trade", tradeArgs(middleOrder(5_000), 5_000));

const start = await Promise.all(
  [creator, first, second].map(async (wallet) => (await wallet.balances()).usdc ?? 0n),
);
console.log(`waiting until market ${id} closes at ${new Date(closesAt * 1000).toISOString()}`);
await new Promise((resolve) => setTimeout(resolve, Math.max(0, closesAt - now()) * 1000));

/** The feed publishes the last price a few seconds after its own time. */
for (let attempt = 1; ; attempt++) {
  const isSettled = (await market(id)).status === "settled";
  const records = isSettled ? readOnly : await settlingRecords(chain, id);
  if (records) {
    await attack("refund a market that has a fair price", "void", [xdr.ScVal.scvU32(id)], records);
    break;
  }
  if (attempt === SETTLE_ATTEMPTS) throw new Error("the closing prices did not arrive");
  await new Promise((resolve) => setTimeout(resolve, 10_000));
}

const payFirst = operation.claim(CONTRACT_ID, id, first.address);
const paySecond = operation.claim(CONTRACT_ID, id, second.address);
await runUnlessDone(second, "Settle, by a trader", operation.settle(CONTRACT_ID, id));
const { result, closing_rate } = await market(id);
console.log(`  the price ended at $${closing_rate} in range ${result + 1} of ${count}`);
await runUnlessDone(second, "Pay the first trader, by the second", payFirst);
await runUnlessDone(second, "Pay the second trader", paySecond);
await runUnlessDone(first, "Return the pool to its creator", operation.withdrawPool(CONTRACT_ID, id));

const end = await Promise.all(
  [creator, first, second].map(async (wallet) => (await wallet.balances()).usdc ?? 0n),
);
["creator", "first trader", "second trader"].forEach((name, i) => {
  console.log(`${name} received $${toNumber((end[i] ?? 0n) - (start[i] ?? 0n)).toFixed(2)}`);
});
if ((await market(id)).vault !== 0n) throw new Error("money was left in the market");

console.log("\n| Step | Transaction |\n| --- | --- |");
for (const { step, hash } of steps) {
  console.log(`| ${step} | [${hash.slice(0, 8)}](https://stellar.expert/explorer/testnet/tx/${hash}) |`);
}
