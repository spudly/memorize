/**
 * Tests for the auth deep-link routing (#149 T2), in the app
 * package's node:test style (see ReviewScreen.test.ts): the link
 * shapes the @spudly/ui auth pages emit must route to the matching
 * screen, and every other URL must be ignored.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { authRouteFromUrl, routeAuthUrl } from "./authLink";

test("auth deep links resolve to their routes", () => {
  assert.equal(authRouteFromUrl("emindray://sign-in"), "sign-in");
  assert.equal(authRouteFromUrl("emindray://sign-up"), "sign-up");
  assert.equal(authRouteFromUrl("emindray://forgot-password"), "forgot-password");
  assert.equal(authRouteFromUrl("emindray://reset-password"), "reset-password");
  assert.equal(authRouteFromUrl("emindray://settings"), "settings");
  // The pre-rename scheme stays accepted, as with drill links.
  assert.equal(authRouteFromUrl("memorize://sign-in"), "sign-in");
}).catch(() => {
  // The node:test runner reports failures itself; this only keeps
  // the returned promise handled (see App.test.ts).
});

test("non-auth URLs resolve to null", () => {
  assert.equal(authRouteFromUrl("emindray://drill/john-3-16"), null);
  assert.equal(authRouteFromUrl("emindray://verses"), null);
  assert.equal(authRouteFromUrl("https://example.com/sign-in"), null);
}).catch(() => {
  // The node:test runner reports failures itself; this only keeps
  // the returned promise handled (see App.test.ts).
});

test("routeAuthUrl dispatches routes, settings, and ignores the rest", () => {
  const opened: string[] = [];
  let settingsOpened = 0;
  const openRoute = (route: string): void => {
    opened.push(route);
  };
  const openSettings = (): void => {
    settingsOpened += 1;
  };
  routeAuthUrl("emindray://sign-up", openRoute, openSettings);
  routeAuthUrl("emindray://settings", openRoute, openSettings);
  routeAuthUrl("emindray://drill/1", openRoute, openSettings);
  routeAuthUrl(null, openRoute, openSettings);
  assert.deepEqual(opened, ["sign-up"]);
  assert.equal(settingsOpened, 1);
}).catch(() => {
  // The node:test runner reports failures itself; this only keeps
  // the returned promise handled (see App.test.ts).
});
