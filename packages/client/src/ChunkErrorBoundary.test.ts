/**
 * Contract test for ChunkErrorBoundary (memorize #185),
 * following the client contract tests' pattern: the boundary
 * is instantiated directly and its rendered output inspected —
 * children render unchanged until a chunk load fails,
 * getDerivedStateFromError flips the boundary to its failed
 * state, the fallback is the DS error Alert carrying the
 * failure copy, and the "Reload the app" action renders only
 * when pressing it would do something (a caller-supplied
 * onReload, or the web default reload) and performs that
 * recovery when invoked ARE the boundary's contract,
 * observable without reading source.
 *
 * The boundary is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the repo
 * root) — the stub's `Alert` is the fallback's component.
 * "react-native" is likewise mapped to reactNativeStub, whose
 * Platform reports "web", so the web default reload is in
 * play whenever a window is present; the tests install and
 * remove a window double on globalThis to pin both sides of
 * that presence check.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the rendered output is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import type { ReactNode } from "react";

import { ChunkErrorBoundary } from "./ChunkErrorBoundary";
import { Alert } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

type WindowDouble = { location: { reload: () => void } };

function setWindow(win: WindowDouble | undefined): void {
  const global = globalThis as { window?: WindowDouble };
  if (win === undefined) {
    delete global.window;
  } else {
    global.window = win;
  }
}

function boundary(props: { children: ReactNode; onReload?: () => void }): ChunkErrorBoundary {
  return new ChunkErrorBoundary(props);
}

function failedBoundary(props: {
  children: ReactNode;
  onReload?: () => void;
}): ChunkErrorBoundary {
  const instance = boundary(props);
  instance.state = { failed: true };
  return instance;
}

afterEach(() => {
  setWindow(undefined);
});

test("getDerivedStateFromError flips the boundary to its failed state", () => {
  assert.deepEqual(ChunkErrorBoundary.getDerivedStateFromError(), { failed: true });
});

test("the boundary starts unfailed and renders its children unchanged", () => {
  const instance = boundary({ children: "PROTECTED CONTENT" });
  assert.deepEqual(instance.state, { failed: false });
  assert.equal(instance.render(), "PROTECTED CONTENT");
});

test("the failed fallback is the DS error Alert with the failure copy and no action when no recovery exists", () => {
  setWindow(undefined);
  const tree = failedBoundary({ children: "PROTECTED CONTENT" }).render() as TestElement;
  assert.equal(tree.type, Alert);
  assert.equal(tree.props.severity, "error");
  assert.equal(tree.props.children, "This section failed to load.");
  assert.equal(
    "actions" in tree.props,
    false,
    "native with no onReload and no window renders no reload action",
  );
});

test("a caller-supplied onReload puts the reload action on the fallback and pressing it runs that action", () => {
  setWindow(undefined);
  let reloads = 0;
  const instance = failedBoundary({
    children: "PROTECTED CONTENT",
    onReload: () => {
      reloads += 1;
    },
  });
  const tree = instance.render() as TestElement;
  const actions = tree.props.actions as { label: string; onPress: () => void }[];
  assert.equal(actions.length, 1);
  assert.equal(actions[0]?.label, "Reload the app");
  actions[0]?.onPress();
  assert.equal(reloads, 1, "the action performs the caller-supplied recovery");
});

test("the web default reload: with a window present the action reloads the page", () => {
  let reloads = 0;
  setWindow({
    location: {
      reload: () => {
        reloads += 1;
      },
    },
  });
  const instance = failedBoundary({ children: "PROTECTED CONTENT" });
  const tree = instance.render() as TestElement;
  const actions = tree.props.actions as { label: string; onPress: () => void }[];
  assert.equal(actions.length, 1, "the web default reload supplies the action");
  actions[0]?.onPress();
  assert.equal(reloads, 1, "the action reloads the page through the window");
});

test("a caller-supplied onReload takes precedence over the web default reload", () => {
  let pageReloads = 0;
  let suppliedReloads = 0;
  setWindow({
    location: {
      reload: () => {
        pageReloads += 1;
      },
    },
  });
  const instance = boundary({
    children: "PROTECTED CONTENT",
    onReload: () => {
      suppliedReloads += 1;
    },
  });
  instance.handleReload();
  assert.equal(suppliedReloads, 1);
  assert.equal(pageReloads, 0, "the supplied recovery replaces the default reload");
});

test("handleReload does nothing where no recovery exists", () => {
  setWindow(undefined);
  const instance = boundary({ children: "PROTECTED CONTENT" });
  assert.equal(instance.canReload, false);
  instance.handleReload();
  assert.equal(instance.state.failed, false, "the no-op reload leaves the boundary untouched");
});
