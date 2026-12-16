/**
 * AuthProvider tests for the web host (#149 T2), in the web
 * package's node:test style with the module-mock pattern the
 * client/app Jest suites get from jest.mock: `../lib/auth` is
 * doubled with a real unconfigured auth store (the lib module
 * itself reads Vite's import.meta.env at load, which the node
 * runner does not provide — its own suite is a later #211
 * tranche), and the provider is then called directly and
 * rendered server-side with probe consumers.
 *
 * The contract pinned here: the provider renders the module's
 * context carrying exactly the app auth store as its value with
 * the children crossing unchanged, `useAuthStore` hands
 * consumers that same store (in or out of a provider — it is
 * also the context default), and `useAuth` reports the store's
 * current state, signed out and settled for an unconfigured
 * store. The subscription-driven updates of `useAuth` are
 * effect-driven and need a DOM renderer; the initial-state
 * contract is what a server render can observe.
 */
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import test, { mock } from "node:test";

import { createAuthStore, type AuthState, type AuthStore } from "@emindray/client";

const authStore = createAuthStore(null);

mock.module("../lib/auth.ts", {
  exports: { authStore },
});

const { AuthProvider, useAuth, useAuthStore } = await import("./AuthProvider.tsx");

type TestElement = {
  type: { $$typeof?: symbol };
  props: Record<string, unknown>;
};

await test("the provider renders the auth context with the app store as its value", () => {
  const tree = AuthProvider({ children: "INNER" }) as unknown as TestElement;
  assert.equal(
    tree.type.$$typeof,
    Symbol.for("react.context"),
    "the provider renders the module's auth context",
  );
  assert.equal(tree.props.value, authStore);
  assert.equal(tree.props.children, "INNER");
});

await test("useAuthStore hands a consumer inside the provider the app store", () => {
  let seen: AuthStore | null = null;
  function Probe(): null {
    seen = useAuthStore();
    return null;
  }
  renderToString(createElement(AuthProvider, null, createElement(Probe)));
  assert.equal(seen, authStore);
});

await test("useAuthStore outside a provider still hands over the app store (the context default)", () => {
  let seen: AuthStore | null = null;
  function Probe(): null {
    seen = useAuthStore();
    return null;
  }
  renderToString(createElement(Probe));
  assert.equal(seen, authStore);
});

await test("useAuth reports the store's current state: signed out and settled when unconfigured", () => {
  let seen: AuthState | null = null;
  function Probe(): null {
    seen = useAuth();
    return null;
  }
  renderToString(createElement(AuthProvider, null, createElement(Probe)));
  assert.deepEqual(seen, { session: null, isLoading: false });
});
