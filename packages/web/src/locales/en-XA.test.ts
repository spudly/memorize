/**
 * en-XA pseudo-locale catalog tests for the web host, in the web
 * package's node:test style: the compiled pseudo-locale catalog is
 * present and every entry is a non-empty message list, so the
 * pseudo-localization pass has strings to expand.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { messages } from "./en-XA";

await test("the en-XA catalog is non-empty", () => {
  assert.ok(Object.keys(messages).length > 0);
});

await test("every en-XA entry is a non-empty list of non-empty strings", () => {
  for (const [id, value] of Object.entries(messages)) {
    assert.ok(Array.isArray(value), `catalog entry "${id}" is not a list`);
    assert.ok(value.length > 0, `catalog entry "${id}" is empty`);
    for (const part of value) {
      assert.equal(typeof part, "string", `catalog entry "${id}" carries a non-string part`);
      assert.notEqual(part, "", `catalog entry "${id}" carries an empty part`);
    }
  }
});
