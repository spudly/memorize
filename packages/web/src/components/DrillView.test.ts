/**
 * Behavioral tests for DrillView's awaited-persistence wiring
 * (#91). The web package has no component renderer in its test
 * setup, so the view's persistence transitions live in
 * drillViewModel and are exercised here directly: drill saves
 * are awaited, a failed save surfaces a message instead of being
 * dropped, and completion navigates back only after the save
 * lands and only while the view is still mounted (a late save
 * must not clear a different drill the user has since opened).
 * The store's awaitable persistence is behavior-tested in
 * packages/core/src/store.test.ts.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { completeDrill, persistDrillProgress } from "./drillViewModel";

void test("drill progress saves are awaited, and a rejection surfaces on the error channel", async () => {
  const gate: { release: (() => void) | null } = { release: null };
  let errors = 0;
  const pending = persistDrillProgress(
    () =>
      new Promise<void>((resolve) => {
        gate.release = resolve;
      }),
    () => {
      errors += 1;
    },
  );
  let settled = false;
  void pending.then(() => {
    settled = true;
  });
  await Promise.resolve();
  assert.equal(settled, false, "the flow does not move on until the save lands");
  gate.release?.();
  await pending;
  assert.equal(errors, 0, "a landed save reports no error");

  let failedErrors = 0;
  await persistDrillProgress(
    () => Promise.reject(new Error("storage full")),
    () => {
      failedErrors += 1;
    },
  );
  assert.equal(failedErrors, 1, "a failed save surfaces instead of being dropped");
});

void test("completion save is awaited and failure keeps the user on the drill", async () => {
  let backs = 0;
  let saveErrors = 0;
  const base = {
    isActive: () => true,
    onBack: () => {
      backs += 1;
    },
    onSaveError: () => {
      saveErrors += 1;
    },
  };
  await completeDrill({ ...base, complete: () => Promise.resolve() });
  assert.equal(backs, 1, "a landed completion save navigates back");
  assert.equal(saveErrors, 0);

  await completeDrill({ ...base, complete: () => Promise.reject(new Error("storage full")) });
  assert.equal(backs, 1, "a failed completion save stays on the drill");
  assert.equal(saveErrors, 1, "a failed completion save surfaces its error");
});

void test("completion navigates back only while the view is still mounted", async () => {
  let active = true;
  let backs = 0;
  await completeDrill({
    complete: () => {
      active = false;
      return Promise.resolve();
    },
    isActive: () => active,
    onBack: () => {
      backs += 1;
    },
    onSaveError: () => null,
  });
  assert.equal(backs, 0, "a save that lands after unmount does not navigate");
});
