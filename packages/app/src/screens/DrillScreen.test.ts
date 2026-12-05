/**
 * Behavioral tests for the Drill screen's awaited-persistence
 * wiring (#91). DrillScreen is a thin host over the DS
 * MemorizationSessionPage; its persistence transitions live in
 * drillViewModel, so they are exercised here directly: drill
 * saves are awaited, a failed save surfaces through the error
 * channel instead of being dropped, and completion navigation
 * goes through finishDrill's still-active guard. (The same
 * finishDrill transitions are also covered in Jest by
 * drillViewModel.test.ts; this suite is the node --test half the
 * app package's test script runs for this screen.)
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { finishDrill, persistDrillProgress } from "./drillViewModel";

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

void test("completion goes through finishDrill with the still-active guard", async () => {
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
  await finishDrill({ ...base, complete: () => Promise.resolve() });
  assert.equal(backs, 1, "a landed completion save navigates back");
  assert.equal(saveErrors, 0);

  await finishDrill({ ...base, complete: () => Promise.reject(new Error("storage full")) });
  assert.equal(backs, 1, "a failed completion save stays on the drill");
  assert.equal(saveErrors, 1, "a failed completion save surfaces its error");

  let active = true;
  await finishDrill({
    ...base,
    isActive: () => active,
    complete: () => {
      active = false;
      return Promise.resolve();
    },
  });
  assert.equal(backs, 1, "a save that lands after leaving the screen does not navigate");
});
