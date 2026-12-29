import { Address, scValToNative, xdr } from "@stellar/stellar-sdk/base";
import * as v from "valibot";

import { type ContractError, readContractError } from "./contract-error.ts";
import {
  type Market,
  marketSchema,
  type Order,
  type Position,
  positionSchema,
  type Quote,
  quoteSchema,
  sourceSchema,
} from "./market.ts";
import type { Chain } from "./network.ts";
import { marketList, orderList } from "./operation.ts";
import type { Result } from "./result.ts";
import { simulate, trySimulate } from "./simulate.ts";

/** One request can name 200 records, and a market has two. */
const MARKETS_PER_REQUEST = 100;
const POSITIONS_PER_REQUEST = 200;
const TRADERS_PER_REQUEST = 100;
/** Thousands of short markets take many requests, and the public network must not get them all at once. */
const REQUESTS_AT_ONCE = 5;
const ATTEMPTS_TO_CATCH_UP = 10;
const CATCH_UP_MS = 1_000;

export async function readMarketCount(chain: Chain): Promise<number> {
  return v.parse(v.number(), await simulate(chain, "market_count", []));
}

/** Markets that do not exist, or that the network has archived, are left out. The answer is at least as
    new as the ledger `since`. */
export async function readMarkets(chain: Chain, ids: readonly number[], since = 0): Promise<Market[]> {
  const pages = await inTurns(inGroups(ids, MARKETS_PER_REQUEST), (group) =>
    readMarketPage(chain, group, since),
  );
  return pages.flat();
}

async function readMarketPage(chain: Chain, ids: readonly number[], since: number): Promise<Market[]> {
  const keys = ids.flatMap((id) => [recordKey(chain, "Market", id), recordKey(chain, "Source", id)]);
  const records = await readRecords(chain, keys, since);
  return ids.flatMap((id, i) => {
    const [market, source] = [records[2 * i], records[2 * i + 1]];
    if (market === undefined || source === undefined) return [];
    return [{ id, ...v.parse(marketSchema, market), source: v.parse(sourceSchema, source) }];
  });
}

export type PositionKey = { marketId: number; trader: string };

/** The positions in the order of `keys`, with `null` where there is none. The answer is at least as new
    as the ledger `since`. */
export async function readPositions(
  chain: Chain,
  keys: readonly PositionKey[],
  since = 0,
): Promise<(Position | null)[]> {
  const pages = await inTurns(inGroups(keys, POSITIONS_PER_REQUEST), async (group) => {
    const records = await readRecords(
      chain,
      group.map(({ marketId, trader }) =>
        recordKey(chain, "Position", marketId, Address.fromString(trader).toScVal()),
      ),
      since,
    );
    return records.map((record) => (record === undefined ? null : v.parse(positionSchema, record)));
  });
  return pages.flat();
}

/** Which of these price markets `settle_many` would settle right now. */
export async function readSettleable(chain: Chain, ids: readonly number[]): Promise<number[]> {
  const results = v.parse(
    v.array(v.nullish(v.number())),
    await simulate(chain, "settle_many", [marketList(ids)]),
  );
  return ids.filter((_, i) => typeof results[i] === "number");
}

/** Which of these price markets `void_many` would refund right now. */
export async function readRefundable(chain: Chain, ids: readonly number[]): Promise<number[]> {
  const results = v.parse(v.array(v.boolean()), await simulate(chain, "void_many", [marketList(ids)]));
  return ids.filter((_, i) => results[i]);
}

/** At most 100 at a time, in the order they joined. */
export async function readTraders(chain: Chain, marketId: number, start: number): Promise<string[]> {
  const args = [marketId, start, TRADERS_PER_REQUEST].map((value) => xdr.ScVal.scvU32(value));
  return v.parse(v.array(v.string()), await simulate(chain, "traders", args));
}

/** What the contract would charge for a trade right now. */
export async function readQuote(
  chain: Chain,
  marketId: number,
  trader: string | null,
  orders: readonly Order[],
): Promise<Result<Quote, ContractError>> {
  const owner = trader ? Address.fromString(trader).toScVal() : xdr.ScVal.scvVoid();
  const answer = await trySimulate(chain, "quote", [xdr.ScVal.scvU32(marketId), owner, orderList(orders)]);
  if (!answer.ok) return { ok: false, error: readContractError(answer.error) };
  return { ok: true, value: v.parse(quoteSchema, answer.value) };
}

function recordKey(chain: Chain, name: string, id: number, ...rest: xdr.ScVal[]): xdr.LedgerKey {
  return xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: Address.fromString(chain.contractId).toScAddress(),
      key: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(name), xdr.ScVal.scvU32(id), ...rest]),
      durability: xdr.ContractDataDurability.persistent,
    }),
  );
}

/** The answer leaves out missing records and does not promise an order, so they are matched by key. */
async function readRecords(chain: Chain, keys: xdr.LedgerKey[], since: number): Promise<unknown[]> {
  if (keys.length === 0) return [];
  const { entries } = await readEntries(chain, keys, since);
  const found = new Map<string, unknown>();
  for (const { key, val } of entries) {
    if (val.type === "contractData") found.set(key.toXDR("base64"), scValToNative(val.contractData.val));
  }
  return keys.map((key) => found.get(key.toXDR("base64")));
}

/** Several computers answer for one RPC address, and some are a ledger or two behind the others. */
async function readEntries(chain: Chain, keys: xdr.LedgerKey[], since: number) {
  for (let attempt = 1; ; attempt++) {
    const answer = await chain.server.getLedgerEntries(...keys);
    if (answer.latestLedger >= since) return answer;
    if (attempt === ATTEMPTS_TO_CATCH_UP) throw new Error(`the RPC server stays behind ledger ${since}`);
    await new Promise((resolve) => setTimeout(resolve, CATCH_UP_MS));
  }
}

/** Runs a few requests at a time and keeps the order of the answers. */
async function inTurns<Group, Answer>(
  groups: readonly Group[],
  read: (group: Group) => Promise<Answer>,
): Promise<Answer[]> {
  const answers: Answer[] = [];
  for (const turn of inGroups(groups, REQUESTS_AT_ONCE)) answers.push(...(await Promise.all(turn.map(read))));
  return answers;
}

function inGroups<Item>(items: readonly Item[], size: number): Item[][] {
  const groups: Item[][] = [];
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
  return groups;
}
