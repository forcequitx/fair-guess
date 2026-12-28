import { once } from "node:events";
import { connect, createServer } from "node:net";

const ANSWER_MS = 1_000;

/** The port that an environment variable names, or the usual one. */
export function readPort(variable: string, usual: number): number {
  const text = process.env[variable];
  if (!text) return usual;
  const port = Number(text);
  if (Number.isInteger(port) && port > 0 && port < 65_536) return port;
  throw new Error(`${variable} must be a whole number from 1 to 65535.`);
}

/** Asks both addresses behind the name `localhost` first. Windows lets a second program listen on a port that
    is taken, and then each of them gets a part of the requests. */
export async function isPortFree(port: number): Promise<boolean> {
  const answers = await Promise.all(["127.0.0.1", "::1"].map((host) => isAnswered(host, port)));
  return !answers.includes(true) && (await canListen(port));
}

function isAnswered(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const connection = connect({ host, port, timeout: ANSWER_MS });
    const finish = (isTaken: boolean) => {
      connection.destroy();
      resolve(isTaken);
    };
    connection.once("connect", () => finish(true));
    /** A free port refuses at once, so silence comes from a program that is too busy. */
    connection.once("timeout", () => finish(true));
    connection.once("error", () => finish(false));
  });
}

/** The system can also hold a port back without any program on it, as Windows does for Hyper-V. */
async function canListen(port: number): Promise<boolean> {
  const server = createServer().listen(port, "127.0.0.1");
  try {
    await once(server, "listening");
  } catch {
    return false;
  }
  server.close();
  await once(server, "close");
  return true;
}
