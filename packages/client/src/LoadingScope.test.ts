/**
 * Contract test for LoadingScope (memorize #184), following the
 * client contract tests' pattern: the provider is called
 * directly and the context element it returns is inspected —
 * the active flag (defaulting to false) and the children cross
 * as the context's value and content — and `useLoadingScope`
 * runs with React's `use` stubbed to a controllable scope value
 * (the app contract tests' hook pattern), pinning its OR
 * contract: the caller's own loading prop OR the enclosing
 * scope puts the piece into its loading state, an explicit
 * false prop falling through to the scope ARE the module's
 * contract, observable without reading source.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree and the hook's return is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { LoadingScope, useLoadingScope } from "./LoadingScope";

let isMockScopedLoading = false;

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return {
    ...actual,
    use: () => isMockScopedLoading,
  };
});

type TestElement = {
  type: { $$typeof?: symbol };
  props: Record<string, unknown>;
};

test("the provider renders the loading context with the active flag as its value", () => {
  const tree = LoadingScope({ active: true, children: "INNER" }) as unknown as TestElement;
  assert.equal(
    tree.type.$$typeof,
    Symbol.for("react.context"),
    "the provider renders the module's loading context",
  );
  assert.equal(tree.props.value, true);
  assert.equal(tree.props.children, "INNER");
});

test("the active flag defaults to false", () => {
  const tree = LoadingScope({ children: "INNER" }) as unknown as TestElement;
  assert.equal(tree.props.value, false, "a composite that does not say it is loading is not");
  const bare = LoadingScope({}) as unknown as TestElement;
  assert.equal(bare.props.value, false);
  assert.equal(bare.props.children, undefined, "children are optional");
});

test("useLoadingScope is true when the caller's own prop is true, whatever the scope", () => {
  isMockScopedLoading = false;
  assert.equal(useLoadingScope(true), true);
  isMockScopedLoading = true;
  assert.equal(useLoadingScope(true), true);
});

test("useLoadingScope falls through to the scope when the prop is false or absent", () => {
  isMockScopedLoading = true;
  assert.equal(useLoadingScope(false), true, "an explicit false prop does not mask the scope");
  assert.equal(useLoadingScope(), true, "no prop reads the scope alone");
  isMockScopedLoading = false;
  assert.equal(useLoadingScope(false), false);
  assert.equal(useLoadingScope(), false);
  assert.equal(useLoadingScope(undefined), false);
});
