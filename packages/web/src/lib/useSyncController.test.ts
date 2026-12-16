/**
 * useSyncController tests for the web host (#149 T3), in the web
 * package's node:test style with the module-mock pattern: `react`
 * is doubled by a slot-based `useMemo` (deps-compared, so a
 * re-render with the same store reuses the controller) plus a
 * capturing `useEffect` (so the effect can be run and cleaned up
 * by hand), the lib sync module is doubled by a recording factory
 * whose return value the test controls, and the global `document`
 * is a recording stub whose visibility state the test sets. The
 * hook itself runs for real.
 *
 * The contract pinned here: the controller is created once per
 * store through the web factory and returned as-is (null when the
 * factory has no controller); the effect subscribes to
 * visibilitychange, a return to visible triggers `syncNow` (a
 * hidden event does not), a rejected `syncNow` is swallowed (the
 * controller captures failures into its state), and cleanup
 * removes the listener and disposes the controller — with a null
 * controller cleanup is a no-op beyond removing the listener.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import * as realReact from "react";
import type { MemorizeStore, SyncController } from "@emindray/client";

// --- Slot-based useMemo + capturing useEffect doubles --------------------

type MemoSlot = { deps: unknown[]; value: unknown };
const memoSlots: MemoSlot[] = [];
let memoCursor = 0;

function memoDouble<T>(factory: () => T, deps: unknown[]): T {
  const index = memoCursor;
  memoCursor += 1;
  const slot = memoSlots[index];
  if (
    slot &&
    slot.deps.length === deps.length &&
    slot.deps.every((dep, depIndex) => Object.is(dep, deps[depIndex]))
  ) {
    return slot.value as T;
  }
  const value = factory();
  memoSlots[index] = { deps: [...deps], value };
  return value;
}

type EffectFn = () => (() => void) | undefined;
let pendingEffect: EffectFn | null = null;

function effectDouble(effect: EffectFn): void {
  pendingEffect = effect;
}

mock.module("react", {
  exports: { ...realReact, useMemo: memoDouble, useEffect: effectDouble },
});

// --- Recording doubles -----------------------------------------------------

const factoryCalls: unknown[] = [];
let factoryResult: SyncController | null = null;

mock.module("./sync.ts", {
  exports: {
    createWebSyncController: (store: unknown): SyncController | null => {
      factoryCalls.push(store);
      return factoryResult;
    },
  },
});

type DocumentDouble = {
  visibilityState: string;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
};

const docListeners = new Map<string, () => void>();
const documentDouble: DocumentDouble = {
  visibilityState: "visible",
  addEventListener: (type, listener) => {
    docListeners.set(type, listener);
  },
  removeEventListener: (type, listener) => {
    if (docListeners.get(type) === listener) {
      docListeners.delete(type);
    }
  },
};
(globalThis as unknown as { document: DocumentDouble }).document = documentDouble;

const { useSyncController } = await import("./useSyncController");

const syncNowCalls: string[] = [];
let syncNowBehavior: () => Promise<boolean> = () => Promise.resolve(true);
const disposeCalls: string[] = [];

const fakeController: SyncController = {
  getState: () => ({ lastSyncedAt: null, isSyncing: false, error: null }),
  subscribe: () => () => {},
  syncNow: (): Promise<boolean> => {
    syncNowCalls.push("syncNow");
    return syncNowBehavior();
  },
  dispose: (): void => {
    disposeCalls.push("dispose");
  },
};

const storeA = { id: "store-a" } as unknown as MemorizeStore;
const storeB = { id: "store-b" } as unknown as MemorizeStore;

const renderHook = (store: MemorizeStore): SyncController | null => {
  memoCursor = 0;
  pendingEffect = null;
  // eslint-disable-next-line react-hooks/rules-of-hooks -- renderHook is this suite's render harness, not a component: it calls the hook under test unconditionally at its top level, exactly as a component body would, so each call is one render against the slot doubles.
  return useSyncController(store);
};

const runEffect = (): (() => void) | undefined => {
  const effect = pendingEffect;
  assert.ok(effect, "the hook registered an effect");
  return effect();
};

const fireVisibilityChange = (): void => {
  const listener = docListeners.get("visibilitychange");
  assert.ok(listener, "the effect subscribed to visibilitychange");
  listener();
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the controller is created once per store and returned as-is", () => {
  factoryCalls.length = 0;
  factoryResult = fakeController;
  assert.equal(renderHook(storeA), fakeController);
  assert.equal(renderHook(storeA), fakeController, "same store reuses the memoized controller");
  assert.deepEqual(factoryCalls, [storeA], "the factory ran once for the store");
  assert.equal(renderHook(storeB), fakeController);
  assert.deepEqual(factoryCalls, [storeA, storeB], "a new store builds a new controller");
});

await test("becoming visible syncs, staying hidden does not, cleanup disposes", async () => {
  factoryResult = fakeController;
  syncNowCalls.length = 0;
  disposeCalls.length = 0;
  syncNowBehavior = () => Promise.resolve(true);
  renderHook(storeA);
  const cleanup = runEffect();
  documentDouble.visibilityState = "visible";
  fireVisibilityChange();
  await flush();
  assert.deepEqual(syncNowCalls, ["syncNow"]);
  documentDouble.visibilityState = "hidden";
  fireVisibilityChange();
  await flush();
  assert.deepEqual(syncNowCalls, ["syncNow"], "a hidden event triggers no sync");
  assert.ok(cleanup, "the effect returned a cleanup");
  cleanup();
  assert.deepEqual(disposeCalls, ["dispose"], "cleanup disposes the controller");
  assert.equal(docListeners.has("visibilitychange"), false, "cleanup removes the listener");
});

await test("a rejected syncNow on visibility is swallowed", async () => {
  factoryResult = fakeController;
  syncNowCalls.length = 0;
  syncNowBehavior = () => Promise.reject(new Error("offline"));
  renderHook(storeA);
  const cleanup = runEffect();
  documentDouble.visibilityState = "visible";
  fireVisibilityChange();
  await flush();
  assert.deepEqual(syncNowCalls, ["syncNow"], "the sync was attempted; its rejection went nowhere");
  cleanup?.();
});

await test("a null controller is returned and its lifecycle is a no-op", async () => {
  factoryResult = null;
  disposeCalls.length = 0;
  assert.equal(renderHook({ id: "store-null" } as unknown as MemorizeStore), null);
  const cleanup = runEffect();
  documentDouble.visibilityState = "visible";
  fireVisibilityChange();
  await flush();
  assert.ok(cleanup, "the effect returned a cleanup");
  cleanup();
  assert.deepEqual(disposeCalls, [], "nothing to dispose");
  assert.equal(docListeners.has("visibilitychange"), false, "cleanup removes the listener");
});
