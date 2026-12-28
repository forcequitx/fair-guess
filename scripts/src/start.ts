import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as wait } from "node:timers/promises";

import { isPortFree, readPort } from "./ports.ts";
import { awaitNewerCopy, replaceEarlierCopy } from "./single-copy.ts";

/** Runs the indexer, the keeper and the site together, until Ctrl+C or until one of them fails. */

const APPS = path.join(import.meta.dirname, "../../apps");
const STOP_WITH_PARENT = new URL("stop-with-parent.ts", import.meta.url).href;
/** On a slow computer, the first page takes a while to build. */
const READY_WITHIN_MS = 180_000;
const ASK_AGAIN_MS = 500;
const ANSWER_MS = 30_000;
const KEEPER_PAUSE_MS = 5_000;
const LONG_STOP_MS = 3_000;

type Name = "indexer" | "keeper" | "web";

const running = new Set<ChildProcess>();
let isReady = false;
let isStopping = false;

/** Waits for each program, because a keeper that is cut off while it opens a market could open it twice. */
async function stopAll(exitCode: number): Promise<never> {
  isStopping = true;
  setTimeout(() => {
    console.log("Waiting for the last transaction, up to three minutes. Ctrl+C stops at once.");
  }, LONG_STOP_MS);
  await Promise.all(
    [...running].map(async (child) => {
      const ended = once(child, "exit");
      if (child.connected) child.disconnect();
      await ended;
    }),
  );
  process.exit(exitCode);
}

function stop(exitCode: number): void {
  if (!isStopping) void stopAll(exitCode);
}

function stopWith(problem: string): void {
  if (isStopping) return;
  console.error(problem);
  stop(1);
}

function run(name: Name, args: string[], env: Record<string, string> = {}): void {
  const child = spawn(process.execPath, ["--import", STOP_WITH_PARENT, ...args], {
    cwd: path.join(APPS, name),
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });
  running.add(child);
  for (const output of [child.stdout, child.stderr]) {
    if (!output) continue;
    createInterface({ input: output }).on("line", (line) => console.log(`${name.padEnd(7)} | ${line}`));
  }
  child.once("exit", () => {
    running.delete(child);
    if (isStopping) return;
    /** The keeper ends itself when nothing has worked for a while, for example after the computer slept. */
    if (name !== "keeper" || !isReady) return stopWith(`The ${name} has stopped, so everything stops.`);
    console.log("The keeper has stopped and starts again in a moment.");
    setTimeout(() => {
      if (!isStopping) run(name, args, env);
    }, KEEPER_PAUSE_MS);
  });
}

async function waitFor(url: string): Promise<void> {
  const deadline = Date.now() + READY_WITHIN_MS;
  while (!isStopping && Date.now() < deadline) {
    const answer = await fetch(url, { signal: AbortSignal.timeout(ANSWER_MS) }).catch(() => null);
    if (answer?.ok) return;
    await wait(ASK_AGAIN_MS);
  }
  stopWith(`${url} did not answer. The reason should be above.`);
}

function readPorts() {
  const ports = { site: readPort("PORT", 3000), indexer: readPort("INDEXER_PORT", 3001) };
  if (ports.site === ports.indexer) throw new Error("PORT and INDEXER_PORT must be different numbers.");
  return ports;
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
  process.on(signal, () => {
    /** The second Ctrl+C. */
    if (isStopping && signal === "SIGINT") {
      for (const child of running) child.kill("SIGKILL");
      process.exit(1);
    }
    stop(0);
  });
}

try {
  const ports = readPorts();
  await replaceEarlierCopy();
  await awaitNewerCopy(() => stop(0));
  for (const [variable, port] of [
    ["PORT", ports.site],
    ["INDEXER_PORT", ports.indexer],
  ] as const) {
    if (await isPortFree(port)) continue;
    throw new Error(
      `Port ${port} is used by another program. Close that program, or set ${variable} to a free number.`,
    );
  }

  const settings = "--env-file=.env.development";
  const migration = spawnSync(process.execPath, [settings, "src/migrate.ts"], {
    cwd: path.join(APPS, "indexer"),
    stdio: "inherit",
  });
  if (migration.status !== 0) throw new Error("The database of the indexer could not be prepared.");

  const hasKeys = existsSync(path.join(APPS, "keeper/.env"));
  const indexerUrl = `http://127.0.0.1:${ports.indexer}`;
  const siteUrl = `http://localhost:${ports.site}`;
  run("indexer", [settings, "src/main.ts"], { PORT: String(ports.indexer) });
  /** The keeper needs the address of the contract, which the settings of the indexer hold. */
  run("keeper", [
    "--env-file=../indexer/.env.development",
    ...(hasKeys ? ["--env-file=.env", "src/main.ts"] : ["src/helper.ts"]),
  ]);
  run(
    "web",
    ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", String(ports.site)],
    { INDEXER_URL: indexerUrl, NEXT_PUBLIC_SITE_URL: siteUrl },
  );

  await Promise.all([waitFor(`${indexerUrl}/api/health`), waitFor(`http://127.0.0.1:${ports.site}/markets`)]);
  if (!isStopping) {
    isReady = true;
    const work = hasKeys ? "opens, settles and pays markets" : "settles and pays markets, without keys";
    console.log(`
Fair Guess is running.

  Site      ${siteUrl}/markets
  Guide     ${siteUrl}/docs
  Indexer   ${indexerUrl}/api/health
  Keeper    ${work}

Press Ctrl+C to stop everything.
`);
  }
} catch (error) {
  stopWith(error instanceof Error ? error.message : String(error));
}
