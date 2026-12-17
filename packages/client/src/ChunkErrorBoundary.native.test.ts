/**
 * Native contract test for ChunkErrorBoundary (memorize #211
 * tranche 27), following the client contract tests' pattern:
 * the boundary is instantiated directly and its rendered
 * output inspected — on native there is no page reload, so
 * the web default recovery is out of play even when a window
 * double is present, the failed fallback renders the DS error
 * Alert with no "Reload the app" action until a native host
 * supplies its own recovery through `onReload`, and pressing
 * that action runs the supplied recovery ARE the boundary's
 * native contract, observable without reading source.
 *
 * The boundary is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the repo
 * root) — the stub's `Alert` is the fallback's component.
 * "react-native" is mocked here to report a native platform
 * ("ios"), so the native side of the boundary's platform
 * split is the one in play — unlike the web contract test,
 * where the mapped reactNativeStub reports "web". The tests
 * install and remove a window double on globalThis to pin
 * that a window's presence alone never supplies a recovery
 * on native.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the rendered output is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import type { ReactNode } from "react";

import { ChunkErrorBoundary } from "./ChunkErrorBoundary";
import { Alert } from "./spudlyUiStub";

jest.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));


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

test("the boundary starts unfailed and renders its children unchanged on native", () => {
  const instance = boundary({ children: "PROTECTED CONTENT" });
  assert.deepEqual(instance.state, { failed: false });
  assert.equal(instance.render(), "PROTECTED CONTENT");
});

test("the failed fallback is the DS error Alert with the failure copy and no action when the native host supplies no recovery", () => {
  const tree = failedBoundary({ children: "PROTECTED CONTENT" }).render() as TestElement;
  assert.equal(tree.type, Alert);
  assert.equal(tree.props.severity, "error");
  assert.equal(tree.props.children, "This section failed to load.");
  assert.equal(
    "actions" in tree.props,
    false,
    "native with no onReload renders no reload action",
  );
});

test("a window's presence does not supply the web default reload on native", () => {
  let pageReloads = 0;
  setWindow({
    location: {
      reload: () => {
        pageReloads += 1;
      },
    },
  });
  const instance = failedBoundary({ children: "PROTECTED CONTENT" });
  assert.equal(instance.canReload, false, "the web default reload is web-only");
  const tree = instance.render() as TestElement;
  assert.equal(
    "actions" in tree.props,
    false,
    "no reload action renders on native from a window alone",
  );
  instance.handleReload();
  assert.equal(pageReloads, 0, "handleReload never reloads a page on native");
});

test("a caller-supplied onReload puts the reload action on the fallback and pressing it runs that recovery", () => {
  let reloads = 0;
  const instance = failedBoundary({
    children: "PROTECTED CONTENT",
    onReload: () => {
      reloads += 1;
    },
  });
  assert.equal(instance.canReload, true, "the supplied recovery is a real recovery on native");
  const tree = instance.render() as TestElement;
  const actions = tree.props.actions as { label: string; onPress: () => void }[];
  assert.equal(actions.length, 1);
  assert.equal(actions[0]?.label, "Reload the app");
  actions[0].onPress();
  assert.equal(reloads, 1, "the action performs the native host's supplied recovery");
});

test("a caller-supplied onReload takes precedence over any window reload on native", () => {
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
  assert.equal(pageReloads, 0, "the supplied recovery replaces the page reload");
});

test("handleReload does nothing where no recovery exists on native", () => {
  const instance = boundary({ children: "PROTECTED CONTENT" });
  assert.equal(instance.canReload, false);
  instance.handleReload();
  assert.equal(instance.state.failed, false, "the no-op reload leaves the boundary untouched");
});
