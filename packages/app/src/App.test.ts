/**
 * Behavioral tests for the native drill deep link (DS #425, #96):
 * `memorize://drill/<id>` is the canonical drill destination on
 * native. The matcher and the routing helper App uses for both
 * entry paths live in src/drillLink.ts, so they are exercised
 * directly here:
 *
 * 1. Both entry paths — cold start (Linking.getInitialURL) and
 *    warm opens (the Linking "url" event) — hand their URL to
 *    routeDrillUrl, which routes it through drillIdFromUrl and
 *    hands the decoded id to the opener (App passes
 *    setDrillingId, whose DrillScreen is keyed by that id, so a
 *    warm link that changes the verse remounts the screen instead
 *    of carrying the previous verse's drill state into the new
 *    verse — DrillScreen initializes its round/peeks state from
 *    the verse on mount only).
 * 2. The matcher is anchored to the drill route: a single
 *    non-empty id segment (no /, ?, or #), one optional trailing
 *    slash, and percent-decoding with a raw-id fallback for
 *    malformed escapes — so non-drill URLs, empty ids, and extra
 *    path segments never open a drill.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { drillIdFromUrl, routeDrillUrl } from "./drillLink";

test("the matcher accepts only the canonical drill route", () => {
  assert.equal(drillIdFromUrl("memorize://drill/john-3-16"), "john-3-16");
  assert.equal(drillIdFromUrl("memorize://drill/john-3-16/"), "john-3-16");
  assert.equal(drillIdFromUrl("memorize://drill/"), null, "empty ids do not match");
  assert.equal(drillIdFromUrl("memorize://drill"), null);
  assert.equal(drillIdFromUrl("memorize://drill/a/b"), null, "extra path segments do not match");
  assert.equal(drillIdFromUrl("memorize://drill/a?x=1"), null, "query strings do not match");
  assert.equal(drillIdFromUrl("memorize://drill/a#frag"), null, "fragments do not match");
  assert.equal(drillIdFromUrl("memorize://verses/john-3-16"), null, "other routes do not match");
  assert.equal(drillIdFromUrl("https://example.com/drill/john-3-16"), null);
  assert.equal(drillIdFromUrl(""), null);
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});

test("the matcher percent-decodes ids, with a raw-id fallback for malformed escapes", () => {
  assert.equal(drillIdFromUrl("memorize://drill/john%203%3A16"), "john 3:16");
  assert.equal(drillIdFromUrl("memorize://drill/%E0%A4%A"), "%E0%A4%A");
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});

test("cold-start and warm urls both route the decoded id to the opener", () => {
  const opened: string[] = [];
  const open = (id: string): void => {
    opened.push(id);
  };
  // The cold-start path hands over the initial URL's value; the
  // warm path hands over the event's URL. Both go through the
  // same helper, so both land on the drill for a canonical link
  // and neither opens anything for any other URL.
  routeDrillUrl("memorize://drill/alma-32-21", open);
  routeDrillUrl("memorize://drill/mosiah%204%3A9", open);
  routeDrillUrl("memorize://settings", open);
  routeDrillUrl(null, open);
  routeDrillUrl(undefined, open);
  assert.deepEqual(opened, ["alma-32-21", "mosiah 4:9"]);
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});
