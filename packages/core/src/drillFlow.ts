/**
 * The drill hosts' shared persistence flows (#91): the native
 * DrillScreen and the web DrillView are mirrors, so the
 * awaited-save transitions both perform live here once, in the
 * logic package, instead of in each host. The store's awaitable
 * persistence itself is behavior-tested in store.test.ts.
 */

/**
 * Await one drill-progress save: the save must land before the
 * drill moves on, and a rejection surfaces through `onError`
 * (the host's message channel) instead of being dropped.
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
 * save surfaces `onSaveError` and stays on the drill so Finish
 * can be retried. A save that lands after the user has already
 * left this drill (tab switch unmounts the host) must NOT
 * navigate: `onBack` clears whatever drill is open by then,
 * which could be a different verse's session, so navigation
 * happens only while `isActive()` still holds at resolution
 * time.
 */
export async function finishDrill(args: {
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
