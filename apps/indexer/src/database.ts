import { DatabaseSync } from "node:sqlite";

import { config } from "./config.ts";

export const database = new DatabaseSync(config.DATABASE_PATH, { timeout: 5_000 });
database.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;");

/** Everything that `write` does is saved together, or not at all. */
export function inTransaction<Value>(write: () => Value): Value {
  database.exec("BEGIN IMMEDIATE");
  try {
    const value = write();
    database.exec("COMMIT");
    return value;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
