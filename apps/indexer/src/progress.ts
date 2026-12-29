import { config } from "./config.ts";
import { database } from "./database.ts";

const find = database.prepare("SELECT cursor, read_until, change FROM progress WHERE contract_id = ?");
const save = database.prepare(
  `INSERT INTO progress (contract_id, cursor, read_until, change) VALUES (?, ?, ?, 0)
   ON CONFLICT (contract_id) DO UPDATE SET cursor = excluded.cursor, read_until = excluded.read_until`,
);
const addChange = database.prepare(
  "UPDATE progress SET change = change + 1 WHERE contract_id = ? RETURNING change",
);

/** How far the contract is copied: the events until `cursor`, and everything until `readUntil`, which is in
    Unix seconds. */
export type Progress = { cursor: string; readUntil: number };

export function readProgress(): Progress | null {
  const row = find.get(config.CONTRACT_ID);
  return row ? { cursor: String(row["cursor"]), readUntil: Number(row["read_until"]) } : null;
}

/** How old the copy is. */
export function secondsBehind(): number {
  return Math.floor(Date.now() / 1000) - (readProgress()?.readUntil ?? 0);
}

export function saveProgress({ cursor, readUntil }: Progress): void {
  save.run(config.CONTRACT_ID, cursor, readUntil);
}

/** The number of the latest change of any market. Whoever knows it can ask for what came after. */
export function latestChange(): number {
  return Number(find.get(config.CONTRACT_ID)?.["change"] ?? 0);
}

export function nextChange(): number {
  return Number(addChange.get(config.CONTRACT_ID)?.["change"]);
}
