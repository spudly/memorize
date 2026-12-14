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

function assertMessageParts(parts: unknown, id: string): void {
  assert.ok(Array.isArray(parts), `catalog entry "${id}" is not a list`);
  assert.ok(parts.length > 0, `catalog entry "${id}" is empty`);
  for (const part of parts) {
    if (typeof part === "string") {
      assert.notEqual(part, "", `catalog entry "${id}" carries an empty part`);
    } else {
      // Compiled Lingui entries carry placeholders and plurals as element
      // arrays, not plain strings — validate their shape recursively.
      assert.ok(Array.isArray(part), `catalog entry "${id}" carries a malformed part`);
      assert.equal(typeof part[0], "string", `catalog entry "${id}" element lacks a name`);
      for (const piece of part.slice(1)) {
        if (typeof piece === "string") continue;
        assert.ok(piece !== null && typeof piece === "object" && !Array.isArray(piece), `catalog entry "${id}" carries a malformed element`);
        for (const option of Object.values(piece as Record<string, unknown>)) assertMessageParts(option, id);
      }
    }
  }
}

await test("every en-XA entry is a non-empty list of valid message parts", () => {
  for (const [id, value] of Object.entries(messages)) assertMessageParts(value, id);
});
