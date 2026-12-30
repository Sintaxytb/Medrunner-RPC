import assert from "node:assert/strict";
import { test } from "node:test";

test("environment is accessible", () => {
  assert.equal(typeof process.env, "object");
});
