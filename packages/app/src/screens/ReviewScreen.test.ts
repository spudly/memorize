/**
 * Behavioral tests for the Review screen's @spudly/ui rewire
 * (spudly/design-system#49). ReviewScreen is a thin host: it keeps
 * the spaced-repetition business logic (the due computation and
 * the outcome recording) in reviewPageModel and drives the DS
 * MemorizeReviewPage entirely through the props that model
 * composes, so the mapping is exercised here against a store
 * double — the same transitions the screen performs, without a
 * JS renderer for the screen itself.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import type { MemorizeStore, ReviewOutcome } from "@emindray/client";
import type { MemorizedVerse } from "@emindray/types";

import { reviewPageProps, toReviewPageVerses } from "./reviewPageModel";

const NOW = new Date("2026-11-09T12:00:00.000Z");

function entry(id: string, nextReviewAt?: string): MemorizedVerse {
  return {
    verse: { id, reference: `Ref ${id}`, text: `Text of ${id}` },
    status: "learning",
    addedAt: "2026-11-01T00:00:00.000Z",
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
    ...(nextReviewAt ? { nextReviewAt } : {}),
  };
}

function storeDouble(entries: MemorizedVerse[]) {
  const recorded: [string, ReviewOutcome][] = [];
  const store = {
    getState: () => ({ data: { verses: entries, settings: {}, updatedAt: "" } }),
    actions: {
      recordReview: (verseId: string, outcome: ReviewOutcome) => {
        recorded.push([verseId, outcome]);
        return Promise.resolve();
      },
    },
  } as unknown as MemorizeStore;
  return { store, recorded };
}

test("the due list is computed app-side and crosses as { id, reference, text }", () => {
  const { store } = storeDouble([
    entry("future", "2026-11-10T00:00:00.000Z"),
    entry("due-now", "2026-11-09T12:00:00.000Z"),
    entry("unscheduled"),
    entry("overdue", "2026-11-08T00:00:00.000Z"),
  ]);
  assert.deepEqual(toReviewPageVerses(store, NOW), [
    { id: "overdue", reference: "Ref overdue", text: "Text of overdue" },
    { id: "due-now", reference: "Ref due-now", text: "Text of due-now" },
  ]);
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});

test("the two page callbacks record the app's two review outcomes by verse id", () => {
  const { store, recorded } = storeDouble([]);
  const props = reviewPageProps(store, NOW);
  props.onRememberedPress("alma-32-21");
  props.onForgotPress("mosiah-4-9");
  assert.deepEqual(recorded, [
    ["alma-32-21", "remembered"],
    ["mosiah-4-9", "forgot"],
  ]);
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});

test("the screen hands the page exactly its verses and callbacks — no view of its own", () => {
  const { store } = storeDouble([entry("due", "2026-11-09T00:00:00.000Z")]);
  const props = reviewPageProps(store, NOW);
  assert.deepEqual(Object.keys(props).sort(), ["onForgotPress", "onRememberedPress", "verses"]);
  assert.equal(props.verses.length, 1);
}).catch(() => {
  // The node:test runner reports a failed test and sets the exit
  // code itself; this only keeps test()'s returned promise handled.
});
