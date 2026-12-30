const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Returns a function that retries `attempt` until it succeeds, waiting longer
 * between tries each time. Calls made while it is already retrying are ignored.
 */
export function createRetry({ attempt, isStopped, minDelayMs, maxDelayMs = 60_000, sleep = wait }) {
  let running = false;

  return async () => {
    if (running) return;
    running = true;
    try {
      for (let n = 0; ; n++) {
        await sleep(Math.min(minDelayMs * 2 ** n, maxDelayMs));
        if (isStopped()) return;
        try { return await attempt(); }
        catch { /* still down: try again */ }
      }
    } finally {
      running = false;
    }
  };
}

/**
 * Keeps a connection to Discord. The library neither reports a socket closed by
 * Discord nor reconnects the same client, so this watches the socket itself and
 * uses a new client for every connection.
 */
export function createDiscordLink({ createClient, onReady, isStopped, sleep, log = console }) {
  let client;

  async function connect() {
    const current = createClient();
    client = current;
    try {
      await current.login();
      watch(current);
    } catch (e) {
      client = undefined;
      await current.destroy().catch(() => {});
      throw e;
    }
    onReady();
  }

  function watch(current) {
    const { socket } = current.transport;
    if (socket?.readyState !== "open") throw new Error("Discord closed the connection");

    const onLost = () => {
      if (client !== current || isStopped()) return;
      client = undefined;
      // The library leaves these running when Discord closes the socket.
      clearInterval(current.transport.heartbeatTimer);
      clearTimeout(current.transport.timeoutTimer);
      log.error("Discord connection lost, reconnecting...");
      reconnect();
    };
    socket.on("error", () => {}); // "close" always follows
    socket.once("close", onLost);
    current.once("disconnected", onLost);
  }

  const reconnect = createRetry({
    attempt: async () => { await connect(); log.log("Reconnected to Discord."); },
    isStopped, sleep, minDelayMs: 5000,
  });

  return {
    connect,
    get user() { return client?.user; },
    close: () => client?.destroy(),
  };
}

/**
 * Keeps the live WebSocket up. `onStale` runs as soon as it drops, and `onLive`
 * once it is back and `refresh` has fetched what was missed. The WebSocket
 * retries by itself at first, then closes: from there it is started again here.
 */
export function keepLive({ ws, refresh, onStale, onLive, isStopped, sleep, log = console }) {
  const resume = createRetry({
    attempt: async () => {
      if (ws.state !== "Connected") await ws.start();
      await refresh();
      if (ws.state !== "Connected") throw new Error("WebSocket dropped again");
      log.log("Live updates are back.");
      onLive();
    },
    isStopped, sleep, minDelayMs: 1000,
  });

  ws.onreconnecting(() => {
    if (isStopped()) return;
    log.error("Live updates lost, hiding live status until they are back.");
    onStale();
  });
  ws.onreconnected(resume);
  ws.onclose(() => {
    if (isStopped()) return;
    onStale();
    return resume();
  });
}
