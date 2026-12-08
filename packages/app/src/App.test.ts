/**
 * Behavioral tests for the native drill deep link (DS #425, #96): `emindray://drill/<id>`
 * is canonical on native; the matcher and routing helper live in src/drillLink.ts and are
 * exercised here. Both entry paths (cold `Linking.getInitialURL`, warm "url" event) go
 * through routeDrillUrl -> drillIdFromUrl -> the opener (setDrillingId; DrillScreen is
 * keyed by id, so a warm link remounts instead of carrying the previous verse's
 * mount-only state). The matcher is anchored: one non-empty id segment (no /, ?, #),
 * optional trailing slash, percent-decoding with a raw-id fallback for malformed escapes.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { drillIdFromUrl, routeDrillUrl } from "./drillLink";

test("the matcher accepts only the canonical drill route", () => {
  assert.equal(drillIdFromUrl("emindray://drill/john-3-16"), "john-3-16");
  assert.equal(drillIdFromUrl("emindray://drill/john-3-16/"), "john-3-16");
  assert.equal(drillIdFromUrl("emindray://drill/"), null, "empty ids do not match");
  assert.equal(drillIdFromUrl("emindray://drill"), null);
  assert.equal(drillIdFromUrl("emindray://drill/a/b"), null, "extra path segments do not match");
  assert.equal(drillIdFromUrl("emindray://drill/a?x=1"), null, "query strings do not match");
  assert.equal(drillIdFromUrl("emindray://drill/a#frag"), null, "fragments do not match");
  assert.equal(drillIdFromUrl("emindray://verses/john-3-16"), null, "other routes do not match");
  assert.equal(drillIdFromUrl("https://example.com/drill/john-3-16"), null);
  assert.equal(drillIdFromUrl(""), null);
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});

test("the matcher still accepts the legacy memorize:// scheme (#163 fallback)", () => {
  assert.equal(drillIdFromUrl("memorize://drill/john-3-16"), "john-3-16");
  assert.equal(drillIdFromUrl("memorize://verses/john-3-16"), null, "other legacy routes do not match");
}).catch(() => {
  // See the note on the first test: node:test reports failures itself.
});

test("the matcher percent-decodes ids, with a raw-id fallback for malformed escapes", () => {
  assert.equal(drillIdFromUrl("emindray://drill/john%203%3A16"), "john 3:16");
  assert.equal(drillIdFromUrl("emindray://drill/%E0%A4%A"), "%E0%A4%A");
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
  routeDrillUrl("emindray://drill/alma-32-21", open);
  routeDrillUrl("emindray://drill/mosiah%204%3A9", open);
  routeDrillUrl("emindray://settings", open);
  routeDrillUrl(null, open);
  routeDrillUrl(undefined, open);
  assert.deepEqual(opened, ["alma-32-21", "mosiah 4:9"]);
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});
