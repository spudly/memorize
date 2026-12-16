/**
 * AuthSurface tests for the web host (#149 T2), in the web
 * package's node:test style: the surface is called directly and
 * the element it returns is inspected — each route hands the
 * shell one of the four lazily loaded auth views, with the
 * close callback crossing as `onSignedIn` only for the two
 * views that can sign the user in — while `authRouteFromPath`
 * runs for real over the path table.
 *
 * The lazy views themselves are not rendered: rendering one
 * would suspend on its dynamic import, which a server render
 * cannot resolve; the dispatch contract (which lazy component,
 * with which props) is what this host module owns.
 */
import assert from "node:assert/strict";
import test from "node:test";

import AuthSurface, { authRouteFromPath, type AuthRoute } from "./AuthSurface";

type TestElement = {
  type: { $$typeof?: symbol };
  props: Record<string, unknown>;
};

const elementFor = (route: AuthRoute, onClose: () => void): TestElement =>
  AuthSurface({ route, onClose }) as unknown as TestElement;

await test("authRouteFromPath names the four auth routes", () => {
  assert.equal(authRouteFromPath("/sign-in"), "sign-in");
  assert.equal(authRouteFromPath("/sign-up"), "sign-up");
  assert.equal(authRouteFromPath("/forgot-password"), "forgot-password");
  assert.equal(authRouteFromPath("/reset-password"), "reset-password");
});

await test("authRouteFromPath tolerates one trailing slash", () => {
  assert.equal(authRouteFromPath("/sign-in/"), "sign-in");
  assert.equal(authRouteFromPath("/reset-password/"), "reset-password");
});

await test("authRouteFromPath returns null for every other path", () => {
  assert.equal(authRouteFromPath("/"), null);
  assert.equal(authRouteFromPath(""), null);
  assert.equal(authRouteFromPath("/search"), null);
  assert.equal(authRouteFromPath("/sign-in/extra"), null);
});

await test("each route renders a distinct lazy view", () => {
  const onClose = (): void => {};
  const types = (["sign-in", "sign-up", "forgot-password", "reset-password"] as const).map(
    (route) => elementFor(route, onClose).type,
  );
  for (const type of types) {
    assert.equal(type.$$typeof, Symbol.for("react.lazy"), "the view is code-split via lazy()");
  }
  assert.equal(new Set(types).size, 4, "no two routes share a view");
});

await test("sign-in and sign-up receive the close callback as onSignedIn", () => {
  const onClose = (): void => {};
  assert.deepEqual(elementFor("sign-in", onClose).props, { onSignedIn: onClose });
  assert.deepEqual(elementFor("sign-up", onClose).props, { onSignedIn: onClose });
});

await test("forgot-password and reset-password receive no props", () => {
  const onClose = (): void => {};
  assert.deepEqual(elementFor("forgot-password", onClose).props, {});
  assert.deepEqual(elementFor("reset-password", onClose).props, {});
});
