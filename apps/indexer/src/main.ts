import { config } from "./config.ts";
import { database } from "./database.ts";
import { follow } from "./follow.ts";
import { server } from "./server.ts";
import { closeStreams } from "./stream.ts";

const stop = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => stop.abort());

/** Only Caddy and the web app on the same machine may reach the service. */
server.listen(config.PORT, "127.0.0.1", () => console.log(`listening on port ${config.PORT}`));
await follow(stop.signal);
/** An open stream never ends by itself, and the server waits for every connection. */
closeStreams();
server.close(() => database.close());
