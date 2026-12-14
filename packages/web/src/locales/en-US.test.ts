/**
 * en-US catalog tests for the web host, in the web package's
 * node:test style: the compiled source catalog carries the app's
 * core strings, and every entry is a non-empty message list.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { messages } from "./en-US";

await test("the en-US catalog carries the core app strings", () => {
  assert.deepEqual(messages["app.title"], ["Emindray"]);
  assert.deepEqual(messages["app.loading"], ["Loading Emindray"]);
  assert.deepEqual(messages["tab.settings"], ["Settings"]);
});

await test("every en-US entry is a non-empty list of non-empty strings", () => {
  const entries = Object.entries(messages);
  assert.ok(entries.length > 0);
  for (const [id, value] of entries) {
    assert.ok(Array.isArray(value), `catalog entry "${id}" is not a list`);
    assert.ok(value.length > 0, `catalog entry "${id}" is empty`);
    for (const part of value) {
      assert.equal(typeof part, "string", `catalog entry "${id}" carries a non-string part`);
      assert.notEqual(part, "", `catalog entry "${id}" carries an empty part`);
    }
  }
});
