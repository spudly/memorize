/**
 * Web storage tests, in the web package's node:test style: webStorage
 * is a thin Promise wrapper over window.localStorage, so the tests
 * install an in-memory localStorage on a stubbed window global and
 * assert the delegation, key by key.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { webStorage } from "./storage";

const backing = new Map<string, string>();

(globalThis as { window?: unknown }).window = {
  localStorage: {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => {
      backing.set(key, value);
    },
    removeItem: (key: string) => {
      backing.delete(key);
    },
  },
};

await test("getItem resolves null for a key that was never set", async () => {
  backing.clear();
  assert.equal(await webStorage.getItem("missing"), null);
});

await test("setItem stores the value where getItem reads it back", async () => {
  backing.clear();
  await webStorage.setItem("emindray:data", "{\"version\":1}");
  assert.equal(backing.get("emindray:data"), "{\"version\":1}");
  assert.equal(await webStorage.getItem("emindray:data"), "{\"version\":1}");
});

await test("setItem overwrites an existing value for the same key", async () => {
  backing.clear();
  await webStorage.setItem("k", "first");
  await webStorage.setItem("k", "second");
  assert.equal(await webStorage.getItem("k"), "second");
});

await test("removeItem deletes only the named key", async () => {
  backing.clear();
  await webStorage.setItem("keep", "1");
  await webStorage.setItem("drop", "2");
  await webStorage.removeItem("drop");
  assert.equal(await webStorage.getItem("drop"), null);
  assert.equal(await webStorage.getItem("keep"), "1");
});
