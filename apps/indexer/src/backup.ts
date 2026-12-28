import { rename, rm } from "node:fs/promises";
import path from "node:path";
import { backup } from "node:sqlite";

import { config } from "./config.ts";
import { database } from "./database.ts";

/** Runs once a day while the indexer works. Each day of the week has its own copy, so seven are kept. */
const name = `backup-${new Date().getUTCDay()}.db`;
const target = path.join(path.dirname(config.DATABASE_PATH), name);

/** The copy of last week stays until the new one is complete. A failure is probably a full disk, so the
    half-written file is removed before the error ends the run. */
try {
  await backup(database, `${target}.part`);
  await rename(`${target}.part`, target);
} catch (error) {
  await rm(`${target}.part`, { force: true });
  throw error;
}
console.log(`saved ${name}`);
database.close();
