import assert from "node:assert/strict";
import { test } from "node:test";
import { createCircuitBreaker, createShutdown } from "../reliability.js";

const fail = async () => { throw new Error("down"); };
const silent = { log() {}, error() {} };

function setupBreaker() {
  const clock = { time: 0 };
  const breaker = createCircuitBreaker({ cooldownMs: 100, now: () => clock.time });
  return { breaker, clock };
}

async function failTimes(breaker, n) {
  for (let i = 0; i < n; i++) await assert.rejects(breaker.run(fail), /down/);
}

test("breaker opens after three failures in a row and closes after the cooldown", async () => {
  const { breaker, clock } = setupBreaker();
  await failTimes(breaker, 2);
  assert.equal(breaker.isOpen(), false);
  await failTimes(breaker, 1);
  assert.equal(breaker.isOpen(), true);
  clock.time = 99;
  assert.equal(breaker.isOpen(), true);
  clock.time = 100;
  assert.equal(breaker.isOpen(), false);
});

test("a success resets the failure count", async () => {
  const { breaker } = setupBreaker();
  await failTimes(breaker, 2);
  assert.equal(await breaker.run(async () => "ok"), "ok");
  await failTimes(breaker, 2);
  assert.equal(breaker.isOpen(), false);
});

test("a failed trial after the cooldown reopens the breaker", async () => {
  const { breaker, clock } = setupBreaker();
  await failTimes(breaker, 3);
  clock.time = 100;
  await failTimes(breaker, 1);
  assert.equal(breaker.isOpen(), true);
});

test("shutdown runs every step and exits even when one fails", async () => {
  const calls = [];
  const shutdown = createShutdown({
    steps: [fail, () => { throw new Error("sync"); }, async () => calls.push("closed")],
    exit: (code) => calls.push(code),
    log: silent,
  });
  await shutdown();
  assert.deepEqual(calls, ["closed", 0]);
});

test("shutdown exits when a step never finishes", async () => {
  const codes = [];
  const shutdown = createShutdown({
    steps: [() => new Promise(() => {})],
    exit: (code) => codes.push(code),
    timeoutMs: 10,
    log: silent,
  });
  await shutdown();
  assert.deepEqual(codes, [0]);
});

test("a second signal exits at once", async () => {
  const codes = [];
  let finish;
  const shutdown = createShutdown({
    steps: [() => new Promise((resolve) => { finish = resolve; })],
    exit: (code) => codes.push(code),
    log: silent,
  });
  assert.equal(shutdown.isStarted(), false);
  const first = shutdown();
  assert.equal(shutdown.isStarted(), true);
  await shutdown();
  assert.deepEqual(codes, [1]);
  finish();
  await first;
});
