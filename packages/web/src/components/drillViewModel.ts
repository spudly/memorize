/**
 * Persistence flows for the drill view (#91), extracted so the
 * awaited-save transitions are testable without rendering the
 * view: progress saves are awaited and a failed save surfaces a
 * message instead of being dropped, and completion navigates
 * back only after the save lands and only while the view is
 * still mounted. The store's awaitable persistence is
 * behavior-tested in packages/core/src/store.test.ts.
 */

/**
 * Await one drill-progress save: the save must land before the
 * drill moves on, and a rejection surfaces through `onError`
 * (the view's message channel) instead of being dropped.
 */
export async function persistDrillProgress(
  save: () => Promise<void>,
  onError: () => void,
): Promise<void> {
  try {
    await save();
  } catch {
    onError();
  }
}

/**
 * The final round's completion flow: the completion save is
 * awaited, and only a successful save navigates back — a failed
 * save surfaces `onSaveError` and keeps the user on the drill. A
 * save that lands after the user has already left this drill
 * must NOT navigate: `onBack` clears whatever drill is open by
 * then, which could be a different verse's session, so
 * navigation happens only while `isActive()` still holds at
 * resolution time.
 */
export async function completeDrill(args: {
  complete(): Promise<void>;
  isActive(): boolean;
  onBack(): void;
  onSaveError(): void;
}): Promise<void> {
  try {
    await args.complete();
  } catch {
    args.onSaveError();
    return;
  }
  if (args.isActive()) {
    args.onBack();
  }
}
