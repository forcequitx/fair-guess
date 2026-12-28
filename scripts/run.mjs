import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Installs the packages, then starts everything with `start`, runs all checks with `verify`, or runs another
    script of the root package. It uses only what Node.js brings, because a fresh copy has no packages yet. */

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const { engines, packageManager } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
const CHECKS = ["format:check", "lint", "check-types", "knip", "test"];

const [task] = process.argv.slice(2);

const versionIn = (text) => (/(\d+)\.(\d+)/.exec(text) ?? [0, 0, 0]).slice(1).map(Number);
const answerOf = (command) => spawnSync(command, { cwd: ROOT, shell: true, encoding: "utf8" });

function stop(message) {
  console.error(message);
  process.exit(1);
}

/** Resolves with the exit code and with what the command printed, which stays empty if it was shown directly. */
function run(command, { isShown = false, env = {} } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, {
      cwd: ROOT,
      shell: true,
      stdio: isShown ? "inherit" : ["ignore", "pipe", "pipe"],
      env: { ...process.env, ...env },
    });
    let output = "";
    child.stdout?.on("data", (text) => (output += text));
    child.stderr?.on("data", (text) => (output += text));
    child.on("close", (code) => resolve({ code: code ?? 1, output }));
  });
}

/** Stays until `start.ts` has stopped its programs. Ctrl+C reaches both processes, the other signals only this. */
function start() {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["scripts/src/start.ts"], { cwd: ROOT, stdio: "inherit" });
    process.on("SIGINT", () => {});
    for (const signal of ["SIGTERM", "SIGHUP"]) process.on(signal, () => child.kill(signal));
    child.on("close", (code) => resolve(code ?? 1));
  });
}

async function verify(pnpm) {
  const commands = CHECKS.map((check) => [check, `${pnpm} ${check}`]);
  const hasRust = answerOf("cargo --version").status === 0;
  if (hasRust) commands.push(["test:contracts", `${pnpm} test:contracts`]);

  const results = await Promise.all(
    commands.map(async ([name, command]) => {
      const { code, output } = await run(command);
      console.log(`${code === 0 ? "passed" : "FAILED"}  ${name}`);
      return { name, code, output };
    }),
  );
  if (!hasRust) console.log("skipped test:contracts, because Rust is not installed (https://rustup.rs)");

  const failed = results.filter(({ code }) => code !== 0);
  for (const { name, output } of failed) console.error(`\n--- ${name} ---\n${output}`);
  return failed.length === 0 ? 0 : 1;
}

const [major, minor] = versionIn(engines.node);
const [ownMajor, ownMinor] = versionIn(process.versions.node);
if (ownMajor < major || (ownMajor === major && ownMinor < minor)) {
  stop(`Fair Guess needs Node.js ${major}.${minor} or newer, and this is ${process.versions.node}.`);
}

/** Another major version of pnpm reads the settings of the workspace differently, so npx fetches the right one. */
const [pnpmMajor] = versionIn(packageManager);
const [installedMajor] = versionIn(answerOf("pnpm --version").stdout ?? "");
const pnpm = installedMajor === pnpmMajor ? "pnpm" : `npx --yes ${packageManager}`;

/** With `CI`, pnpm never stops at a question. */
const installed = await run(`${pnpm} install --frozen-lockfile`, { isShown: true, env: { CI: "true" } });
if (installed.code !== 0) stop("The packages could not be installed. The reason is above.");

if (task === "start") process.exitCode = await start();
else if (task === "verify") process.exitCode = await verify(pnpm);
else process.exitCode = (await run(`${pnpm} ${task}`, { isShown: true })).code;
