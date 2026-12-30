import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { setImmediate as settle } from "node:timers/promises";
import { createDiscordLink, createRetry, keepLive } from "../connections.js";

const silent = { log() {}, error() {} };
const running = () => false;
const sleep = async () => {};

test("retry waits longer each time, up to the maximum, until it succeeds", async () => {
  const delays = [];
  let tries = 0;
  const retry = createRetry({
    attempt: async () => { if (++tries < 5) throw new Error("down"); },
    isStopped: running, minDelayMs: 5, maxDelayMs: 30,
    sleep: async (ms) => { delays.push(ms); },
  });
  await Promise.all([retry(), retry()]);
  assert.deepEqual(delays, [5, 10, 20, 30, 30]);
});

test("retry stops when the script is shutting down", async () => {
  let stopped = false;
  let tries = 0;
  const retry = createRetry({
    attempt: async () => { tries++; stopped = true; throw new Error("down"); },
    isStopped: () => stopped, minDelayMs: 1, sleep,
  });
  await retry();
  assert.equal(tries, 1);
});

class FakeClient extends EventEmitter {
  constructor(loginError) {
    super();
    this.loginError = loginError;
    this.user = {};
    this.transport = { socket: Object.assign(new EventEmitter(), { readyState: "open" }) };
  }
  async login() { if (this.loginError) throw this.loginError; }
  async destroy() { this.destroyed = true; }
}

function setupDiscord({ loginErrors = [], isStopped = running } = {}) {
  const clients = [];
  let ready = 0;
  const link = createDiscordLink({
    createClient: () => {
      clients.push(new FakeClient(loginErrors[clients.length]));
      return clients.at(-1);
    },
    onReady: () => { ready++; },
    isStopped, sleep, log: silent,
  });
  return { link, clients, readyCount: () => ready };
}

test("a socket closed by Discord leads to a new client", async () => {
  const { link, clients, readyCount } = setupDiscord({ loginErrors: [undefined, new Error("closed")] });
  await link.connect();
  clients[0].transport.socket.emit("close");
  clients[0].emit("disconnected");
  assert.equal(link.user, undefined);
  await settle();
  assert.equal(clients.length, 3);
  assert.equal(clients[1].destroyed, true);
  assert.equal(link.user, clients[2].user);
  assert.equal(readyCount(), 2);
});

test("a first connection that fails is reported, not retried", async () => {
  const { link, clients } = setupDiscord({ loginErrors: [new Error("no Discord")] });
  await assert.rejects(link.connect(), /no Discord/);
  await settle();
  assert.equal(clients.length, 1);
});

test("Discord is not reconnected during shutdown", async () => {
  let stopped = false;
  const { link, clients } = setupDiscord({ isStopped: () => stopped });
  await link.connect();
  stopped = true;
  clients[0].transport.socket.emit("close");
  await settle();
  assert.equal(clients.length, 1);
});

function setupLive({ startErrors = 0, refreshErrors = 0, isStopped = running } = {}) {
  const events = [];
  const on = {};
  const ws = {
    state: "Connected",
    onreconnecting: (f) => { on.reconnecting = f; },
    onreconnected: (f) => { on.reconnected = f; },
    onclose: (f) => { on.close = f; },
    start: async () => {
      events.push("start");
      if (startErrors-- > 0) throw new Error("down");
      ws.state = "Connected";
    },
  };
  keepLive({
    ws, isStopped, sleep, log: silent,
    refresh: async () => { events.push("refresh"); if (refreshErrors-- > 0) throw new Error("down"); },
    onStale: () => events.push("stale"),
    onLive: () => events.push("live"),
  });
  return { ws, on, events };
}

test("live status is hidden on a drop and only returns after a refresh", async () => {
  const { ws, on, events } = setupLive({ refreshErrors: 1 });
  ws.state = "Reconnecting";
  on.reconnecting();
  assert.deepEqual(events, ["stale"]);
  ws.state = "Connected";
  await on.reconnected();
  assert.deepEqual(events, ["stale", "refresh", "refresh", "live"]);
});

test("a closed WebSocket is started again until it works", async () => {
  const { ws, on, events } = setupLive({ startErrors: 2 });
  ws.state = "Disconnected";
  await on.close();
  assert.deepEqual(events, ["stale", "start", "start", "start", "refresh", "live"]);
});

test("the WebSocket is not started again during shutdown", async () => {
  const { on, events } = setupLive({ isStopped: () => true });
  await on.close();
  assert.deepEqual(events, []);
});
