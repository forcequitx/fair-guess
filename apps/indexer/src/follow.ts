import { readChanges } from "@fair-guess/kit/event";
import { connect } from "@fair-guess/kit/network";
import { readMarketCount, readMarkets, readPositions, readTraders } from "@fair-guess/kit/read";
import { setAlarm } from "@fair-guess/service-kit/alarm";
import { errorText } from "@fair-guess/service-kit/error-text";
import { followLedgers } from "@fair-guess/service-kit/ledgers";
import { retryDelay, sleep } from "@fair-guess/service-kit/sleep";

import { config } from "./config.ts";
import { inTransaction } from "./database.ts";
import { saveEvent } from "./history.ts";
import { announce } from "./live.ts";
import { markOutdated, readOutdated, unmarkOutdated } from "./outdated.ts";
import { latestChange, nextChange, readProgress, saveProgress } from "./progress.ts";
import {
  marketsThatCanChange,
  marketsWithoutAllPositions,
  savedMarkets,
  savedPositions,
  saveMarket,
  savePoolReturn,
  savePosition,
  saveRates,
} from "./records.ts";

const EVENTS_PER_REQUEST = 1_000;
/** Every round goes to the open pages as one message. */
const RECORDS_PER_ROUND = 200;
/** Ledgers come about every five seconds, so a longer pause means that the question for them hangs. */
const LONGEST_PAUSE_MS = 10_000;
const BEHIND_MS = 500;
/** The network keeps old events for about a week and drops the oldest all the time, so start a little later. */
const SKIP_OLDEST_LEDGERS = 100;

const log = (text: string) => console.log(`${new Date().toISOString()} ${text}`);

const chain = connect(config.CONTRACT_ID, config.RPC_URL);

/** Copies what happens in the contract into the database, ledger by ledger, until `stop`. */
export async function follow(stop: AbortSignal): Promise<void> {
  const alarm = setAlarm(stop);
  let newestLedger = 0;
  const onLedger = (sequence: number) => {
    newestLedger = sequence;
    alarm.ring();
  };
  void followLedgers(chain, onLedger, stop);
  let failures = 0;
  /** Events can be missing at the start and after a long time offline. Only then every market is compared. */
  let hasGaps = true;
  while (!stop.aborted) {
    try {
      const page = await readNextPage(failures > 0);
      hasGaps ||= page.isAfterGap;
      if (page.isCaughtUp && hasGaps) {
        await findGaps(stop);
        hasGaps = false;
      }
      /** While it catches up, the records would only be read again and again. */
      if (page.isCaughtUp) {
        await readRecords(page.latestLedger, stop);
        /** The copy is current only now, because the events alone change no market. */
        if (!stop.aborted) saveProgress({ cursor: page.cursor, readUntil: page.readAt });
        /** Several computers answer for one RPC address, and the one that was asked can be behind. */
        await alarm.wait(page.latestLedger < newestLedger ? BEHIND_MS : LONGEST_PAUSE_MS);
      }
      failures = 0;
    } catch (error) {
      failures += 1;
      log(`the contract could not be read: ${errorText(error)}`);
      await sleep(retryDelay(failures), stop);
    }
  }
}

/** One request covers a limited number of ledgers, so catching up takes several. After more than a week
    offline the network refuses the saved place, and reading goes on at the oldest event it still has. */
async function readNextPage(hasFailed: boolean) {
  const progress = readProgress();
  const isLost = progress !== null && hasFailed && ledgerOf(progress.cursor) < (await oldestLedger());
  if (isLost) log(`events are missing after ${progress.cursor}`);
  const from =
    progress && !isLost
      ? { cursor: progress.cursor }
      : { startLedger: (await oldestLedger()) + SKIP_OLDEST_LEDGERS };
  const changes = await readChanges(chain, from, EVENTS_PER_REQUEST);
  const { events, poolReturns, markets, positions, rates, cursor, latestLedger, isFull } = changes;
  const isCaughtUp = !isFull && (cursor === progress?.cursor || ledgerOf(cursor) >= latestLedger);
  const readAt = Math.floor(Date.now() / 1000);
  const hasNewRates = inTransaction(() => {
    saveProgress({ cursor, readUntil: progress?.readUntil ?? 0 });
    for (const event of events) saveEvent(event);
    for (const poolReturn of poolReturns) savePoolReturn(poolReturn);
    markOutdated({ markets, positions });
    /** Any position could have changed in the events that were missed. Saved together with the new place, the
        list also survives a stop before the positions are read again. */
    if (isLost) markOutdated({ markets: [], positions: savedPositions() });
    return saveRates(rates);
  });
  if (hasNewRates) announce({ change: latestChange(), markets: [], traders: [], hasNewRates });
  return { cursor, readAt, isCaughtUp, isAfterGap: isLost, latestLedger };
}

/** Reads the outdated records from the contract. The answer is at least as new as the last events. What is
    left at `stop` stays on the saved list for the next start. */
async function readRecords(latestLedger: number, stop: AbortSignal): Promise<void> {
  while (!stop.aborted) {
    const outdated = readOutdated(RECORDS_PER_ROUND);
    if (outdated.markets.length === 0 && outdated.positions.length === 0) return;
    const [markets, positions] = await Promise.all([
      readMarkets(chain, outdated.markets, latestLedger),
      readPositions(chain, outdated.positions, latestLedger),
    ]);
    const saved = inTransaction(() => {
      const change = nextChange();
      const records = markets.map((market) => saveMarket(market, change));
      outdated.positions.forEach((key, i) => {
        const position = positions[i];
        if (position) savePosition(key, position);
      });
      unmarkOutdated(outdated);
      return { change, markets: records };
    });
    const traders = [...new Set(outdated.positions.map(({ trader }) => trader))];
    announce({ ...saved, traders, hasNewRates: false });
  }
}

/** Puts everything on the list that may have changed without an event being read here. */
async function findGaps(stop: AbortSignal): Promise<void> {
  const count = await readMarketCount(chain);
  const saved = savedMarkets();
  const unknown = Array.from({ length: count }, (_, i) => i + 1).filter((id) => !saved.has(id));
  markOutdated({ markets: [...unknown, ...marketsThatCanChange()], positions: [] });
  await readRecords(0, stop);
  for (const { id, traders } of marketsWithoutAllPositions()) {
    for (let start = 0; start < traders && !stop.aborted;) {
      const page = await readTraders(chain, id, start);
      if (page.length === 0) break;
      markOutdated({ markets: [], positions: page.map((trader) => ({ marketId: id, trader })) });
      start += page.length;
    }
  }
  log(`${count} markets compared with the contract`);
}

async function oldestLedger(): Promise<number> {
  return (await chain.server.getHealth()).oldestLedger;
}

/** The upper 32 bits of the first number in a cursor are the ledger. */
function ledgerOf(cursor: string): number {
  return Number(BigInt(cursor.split("-")[0] ?? 0) >> 32n);
}
