/**
 * Contract test for the shared types module, in the node:test
 * style the server and web packages use: the module is mostly
 * types, and its whole runtime surface is the DATA_VERSION
 * constant, the DEFAULT_SETTINGS, and createEmptyAppData —
 * a fresh blob at the current version, with no verses and no
 * tombstones, settings copied from (never aliased to) the
 * defaults, and a fresh ISO updatedAt stamp on every call ARE
 * the module's runtime contract, observable without reading
 * source.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { createEmptyAppData, DATA_VERSION, DEFAULT_SETTINGS } from "./index.ts";

test("DATA_VERSION is 1, the persisted blob format version", () => {
  assert.equal(DATA_VERSION, 1);
});

test("DEFAULT_SETTINGS points at the production gospel engine", () => {
  assert.deepEqual(DEFAULT_SETTINGS, {
    gospelEngineBaseUrl: "https://engine.ibeco.me",
  });
});

test("createEmptyAppData returns a fresh, empty blob at the current version", () => {
  const data = createEmptyAppData();
  assert.equal(data.version, 1);
  assert.deepEqual(data.verses, []);
  assert.deepEqual(data.deletedVerses, []);
  assert.deepEqual(data.settings, DEFAULT_SETTINGS);
  assert.match(data.updatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.ok(
    Math.abs(Date.now() - Date.parse(data.updatedAt)) < 60_000,
    "updatedAt is stamped at creation time",
  );
});

test("createEmptyAppData copies the default settings instead of aliasing them", () => {
  const data = createEmptyAppData();
  assert.notEqual(data.settings, DEFAULT_SETTINGS);
  data.settings.gospelEngineBaseUrl = "https://changed.example";
  assert.equal(DEFAULT_SETTINGS.gospelEngineBaseUrl, "https://engine.ibeco.me");
  assert.equal(
    createEmptyAppData().settings.gospelEngineBaseUrl,
    "https://engine.ibeco.me",
    "later blobs still start from the untouched defaults",
  );
});

test("every createEmptyAppData call returns independent containers", () => {
  const first = createEmptyAppData();
  const second = createEmptyAppData();
  assert.notEqual(first, second);
  assert.notEqual(first.verses, second.verses);
  assert.notEqual(first.deletedVerses, second.deletedVerses);
  assert.notEqual(first.settings, second.settings);
});
