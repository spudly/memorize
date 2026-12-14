/**
 * In-memory SyncStore tests, in the server package's node:test style:
 * profile recording, push/pull round-trips scoped per user, the
 * since-cursor filter, tombstone handling, and settings storage.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { createInMemorySyncStore } from "./syncStore.ts";
import type { SyncVerse } from "./syncTypes.ts";

const verse = (overrides: Partial<SyncVerse> = {}): SyncVerse => ({
  verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world..." },
  status: "learning",
  addedAt: "2026-01-01T00:00:00.000Z",
  drillRound: 0,
  drillPeeks: 0,
  reviewsCompleted: 0,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

await test("ensureProfile records the caller's profile", async () => {
  const store = createInMemorySyncStore();
  await store.ensureProfile("user-1", "one@example.com");
  assert.equal(store.profiles.get("user-1"), "one@example.com");
  assert.equal(store.profiles.size, 1);
});

await test("a fresh user's pull is empty with null settings", async () => {
  const store = createInMemorySyncStore();
  const pulled = await store.pull("user-1", null);
  assert.deepEqual(pulled.verses, []);
  assert.deepEqual(pulled.tombstones, []);
  assert.equal(pulled.settings, null);
});

await test("push then pull round-trips verses and settings for the same user only", async () => {
  const store = createInMemorySyncStore();
  const settings = {
    settings: { gospelEngineBaseUrl: "https://engine.example" },
    updatedAt: "2026-01-02T00:00:00.000Z",
  };
  await store.push("user-1", { verses: [verse()], tombstones: [], settings });
  const pulled = await store.pull("user-1", null);
  assert.deepEqual(
    pulled.verses.map((entry) => entry.verse.id),
    ["john-3-16"],
  );
  assert.deepEqual(pulled.settings, settings);
  const other = await store.pull("user-2", null);
  assert.deepEqual(other.verses, []);
  assert.equal(other.settings, null);
});

await test("pull honours the since cursor against updatedAt", async () => {
  const store = createInMemorySyncStore();
  await store.push("user-1", { verses: [verse()], tombstones: [], settings: null });
  const after = await store.pull("user-1", "2026-06-01T00:00:00.000Z");
  assert.deepEqual(after.verses, []);
  const before = await store.pull("user-1", "2025-01-01T00:00:00.000Z");
  assert.equal(before.verses.length, 1);
});

await test("a tombstone push removes the verse and records the tombstone", async () => {
  const store = createInMemorySyncStore();
  await store.push("user-1", { verses: [verse()], tombstones: [], settings: null });
  const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
  const pushed = await store.push("user-1", { verses: [], tombstones: [tombstone], settings: null });
  assert.deepEqual(pushed.tombstones, [tombstone]);
  const pulled = await store.pull("user-1", null);
  assert.deepEqual(pulled.verses, []);
  assert.deepEqual(pulled.tombstones, [tombstone]);
});
