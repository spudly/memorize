/**
 * Tab-routing tests for the web host (#199), in the web package's
 * node:test style: the canonical tab paths, the path-to-tab parser,
 * and the drill-path parser the host routes by.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { drillIdFromPath, TAB_HREFS, tabFromPath } from "./tabRouting";

await test("TAB_HREFS names each tab's canonical path", () => {
  assert.deepEqual(TAB_HREFS, {
    verses: "/",
    search: "/search",
    review: "/review",
    settings: "/settings",
  });
});

await test("tabFromPath resolves every tab path, trailing slash included", () => {
  assert.equal(tabFromPath("/"), "verses");
  assert.equal(tabFromPath("/search"), "search");
  assert.equal(tabFromPath("/review"), "review");
  assert.equal(tabFromPath("/settings"), "settings");
  assert.equal(tabFromPath("/search/"), "search");
});

await test("tabFromPath returns null for non-tab paths", () => {
  assert.equal(tabFromPath("/drill/john-3-16"), null);
  assert.equal(tabFromPath("/sign-in"), null);
  assert.equal(tabFromPath("/privacy"), null);
  assert.equal(tabFromPath("/search/results"), null);
});

await test("drillIdFromPath reads the verse id from a drill path", () => {
  assert.equal(drillIdFromPath("/drill/john-3-16"), "john-3-16");
  assert.equal(drillIdFromPath("/drill/john-3-16/"), "john-3-16");
  assert.equal(drillIdFromPath("/drill/john%203%3A16"), "john 3:16");
});

await test("drillIdFromPath returns the raw id when it is not valid percent-encoding", () => {
  assert.equal(drillIdFromPath("/drill/%E0%A4%A"), "%E0%A4%A");
});

await test("drillIdFromPath returns null for every other path", () => {
  assert.equal(drillIdFromPath("/"), null);
  assert.equal(drillIdFromPath("/drill/"), null);
  assert.equal(drillIdFromPath("/drill/john-3-16/extra"), null);
  assert.equal(drillIdFromPath("/search"), null);
});
