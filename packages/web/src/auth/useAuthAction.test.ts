/**
 * useAuthAction tests for the web host (#149 T2), in the web
 * package's node:test style with `react` doubled by a slot-based
 * `useState`: the hook is plain state plumbing, so a recording
 * state slot lets the suite call the hook directly and re-call
 * it (the re-render) after each transition, pinning the whole
 * contract — run sets loading and clears any prior error, a
 * clean result stops loading and fires onSuccess, an error
 * result stops loading and surfaces the error without firing
 * onSuccess, and a rejected action surfaces the generic message.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import * as realReact from "react";

// --- Slot-based useState double ----------------------------------------

const slots: unknown[] = [];
let cursor = 0;

function stateDouble<T>(initial: T): [T, (next: T) => void] {
  const index = cursor;
  cursor += 1;
  if (!(index in slots)) {
    slots[index] = initial;
  }
  const setState = (next: T): void => {
    slots[index] = next;
  };
  return [slots[index] as T, setState];
}

mock.module("react", {
  exports: { ...realReact, useState: stateDouble },
});

const { useAuthAction } = await import("./useAuthAction");

const renderHook = (onSuccess?: () => void): ReturnType<typeof useAuthAction> => {
  cursor = 0;
  // eslint-disable-next-line react-hooks/rules-of-hooks -- renderHook is this suite's render harness, not a component: it calls the hook under test unconditionally at its top level, exactly as a component body would, so each call is one render against the slot double.
  return useAuthAction(onSuccess);
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the hook starts settled: not loading, no error", () => {
  slots.length = 0;
  const state = renderHook();
  assert.equal(state.loading, false);
  assert.equal(state.error, null);
  assert.equal(typeof state.run, "function");
});

await test("run sets loading and clears the error while the action is in flight", async () => {
  slots.length = 0;
  // The Promise executor runs synchronously, so resolveAction is
  // assigned before it is called below; a `| null` initial value
  // narrows the variable to never at the call site (TS2349).
  let resolveAction!: (result: { error: string | null }) => void;
  const pending = new Promise<{ error: string | null }>((resolve) => {
    resolveAction = resolve;
  });
  const state = renderHook();
  state.run(() => pending);
  const inFlight = renderHook();
  assert.equal(inFlight.loading, true);
  assert.equal(inFlight.error, null);
  resolveAction({ error: null });
  await flush();
});

await test("a clean result stops loading and fires onSuccess exactly once", async () => {
  slots.length = 0;
  let successes = 0;
  const state = renderHook(() => {
    successes += 1;
  });
  state.run(() => Promise.resolve({ error: null }));
  await flush();
  const settled = renderHook();
  assert.equal(settled.loading, false);
  assert.equal(settled.error, null);
  assert.equal(successes, 1);
});

await test("an error result stops loading, surfaces the error, and skips onSuccess", async () => {
  slots.length = 0;
  let successes = 0;
  const state = renderHook(() => {
    successes += 1;
  });
  state.run(() => Promise.resolve({ error: "Invalid credentials" }));
  await flush();
  const settled = renderHook();
  assert.equal(settled.loading, false);
  assert.equal(settled.error, "Invalid credentials");
  assert.equal(successes, 0);
});

await test("a rejected action surfaces the generic message and skips onSuccess", async () => {
  slots.length = 0;
  let successes = 0;
  const state = renderHook(() => {
    successes += 1;
  });
  state.run(() => Promise.reject(new Error("network down")));
  await flush();
  const settled = renderHook();
  assert.equal(settled.loading, false);
  assert.equal(settled.error, "Something went wrong. Try again.");
  assert.equal(successes, 0);
});

await test("the hook works with no onSuccess callback", async () => {
  slots.length = 0;
  const state = renderHook();
  state.run(() => Promise.resolve({ error: null }));
  await flush();
  const settled = renderHook();
  assert.equal(settled.loading, false);
  assert.equal(settled.error, null);
});
