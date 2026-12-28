import { createHash } from "node:crypto";
import { once } from "node:events";
import { rm } from "node:fs/promises";
import { connect, createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

/** Two copies in one folder would share the database of the indexer and the account of the keeper. So the copy
    that runs listens at an address made from its folder, and a newer one connects there to replace it. */

const folder = createHash("sha256")
  .update(import.meta.dirname)
  .digest("hex")
  .slice(0, 16);
const isWindows = process.platform === "win32";
const ADDRESS = isWindows
  ? `\\\\.\\pipe\\fair-guess-${folder}`
  : path.join(tmpdir(), `fair-guess-${folder}.sock`);

/** Asks an earlier copy to stop, and waits until it has ended. */
export async function replaceEarlierCopy(): Promise<void> {
  const connection = connect(ADDRESS);
  const isRunning = await once(connection, "connect").then(
    () => true,
    () => false,
  );
  if (isRunning) {
    console.log("Fair Guess already runs from this folder. Stopping that copy first.");
    /** The other side never closes the connection itself. It breaks when that process ends. */
    connection.on("error", () => {}).resume();
    await new Promise((resolve) => connection.once("close", resolve));
  }
  /** Outside Windows the address is a file. It outlives its process, and nobody can listen there until it is gone. */
  if (!isWindows) await rm(ADDRESS, { force: true });
}

/** Calls `stop` when a newer copy wants to take over. */
export async function awaitNewerCopy(stop: () => void): Promise<void> {
  const server = createServer((connection) => {
    connection.on("error", () => {});
    console.log("A newer copy of Fair Guess takes over.");
    stop();
  });
  server.listen(ADDRESS);
  await once(server, "listening");
}
