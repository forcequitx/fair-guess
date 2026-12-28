/** `start.ts` loads this into each program before its own code. When `start.ts` closes the connection, or ends in
    any other way, the program gets the signal at which it stops cleanly. Windows cannot send that signal
    from one process to another. */

let stopsCleanly = false;
process.on("newListener", (event) => {
  if (event === "SIGTERM") stopsCleanly = true;
});
process.once("disconnect", () => {
  /** The program may have had the signal already and be finishing its work, so only one without a way to stop
      is ended here. */
  if (stopsCleanly) process.emit("SIGTERM", "SIGTERM");
  else process.exit();
});
