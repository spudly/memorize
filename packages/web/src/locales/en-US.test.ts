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

await test("every en-US entry is a non-empty list of valid message parts", () => {
  const entries = Object.entries(messages);
  assert.ok(entries.length > 0);
  for (const [id, value] of entries) assertMessageParts(value, id);
});
