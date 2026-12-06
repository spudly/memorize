import { finishDrill, persistDrillProgress } from "./drillFlow";

describe("persistDrillProgress (#91)", () => {
  test("the flow does not move on until the save lands", async () => {
    const gate: { release: (() => void) | null } = { release: null };
    const onError = jest.fn();
    const pending = persistDrillProgress(
      () =>
        new Promise<void>((resolve) => {
          gate.release = resolve;
        }),
      onError,
    );
    let settled = false;
    const markSettled = (): void => {
      settled = true;
    };
    pending.then(markSettled, markSettled);
    await Promise.resolve();
    expect(settled).toBe(false);
    gate.release?.();
    await pending;
    expect(onError).not.toHaveBeenCalled();
  });

  test("a rejected save surfaces on the error channel instead of being dropped", async () => {
    const onError = jest.fn();
    await persistDrillProgress(() => Promise.reject(new Error("storage full")), onError);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});

describe("finishDrill (#91)", () => {
  test("does not navigate back until the completion save resolves", async () => {
    const gate: { release: (() => void) | null } = { release: null };
    const onBack = jest.fn();
    const onSaveError = jest.fn();
    const pending = finishDrill({
      complete: () =>
        new Promise<void>((resolve) => {
          gate.release = resolve;
        }),
      isActive: () => true,
      onBack,
      onSaveError,
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(onBack).not.toHaveBeenCalled();
    expect(onSaveError).not.toHaveBeenCalled();

    gate.release?.();
    await pending;
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onSaveError).not.toHaveBeenCalled();
  });

  test("a rejected completion save reports the error and stays on the drill", async () => {
    const onBack = jest.fn();
    const onSaveError = jest.fn();
    await finishDrill({
      complete: () => Promise.reject(new Error("storage full")),
      isActive: () => true,
      onBack,
      onSaveError,
    });
    expect(onSaveError).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
  });

  test("a save that lands after the user left does not navigate", async () => {
    let active = true;
    const onBack = jest.fn();
    const onSaveError = jest.fn();
    const pending = finishDrill({
      complete: () => {
        active = false;
        return Promise.resolve();
      },
      isActive: () => active,
      onBack,
      onSaveError,
    });
    await pending;
    expect(onBack).not.toHaveBeenCalled();
    expect(onSaveError).not.toHaveBeenCalled();
  });
});
