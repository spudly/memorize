import type { MemorizeStore } from "@emindray/client";
import type { MemorizedVerse } from "@emindray/types";

import { reviewPageProps, toReviewPageVerses } from "./reviewPageModel";

function record(overrides: Partial<MemorizedVerse> = {}): MemorizedVerse {
  return {
    verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world..." },
    status: "learning",
    addedAt: "2026-01-01T00:00:00.000Z",
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

type RecordedReview = { verseId: string; outcome: string };

function fakeStore(verses: MemorizedVerse[]): { store: MemorizeStore; recorded: RecordedReview[] } {
  const recorded: RecordedReview[] = [];
  const store = {
    ready: Promise.resolve(),
    getState: () => ({
      data: {
        version: 1,
        verses,
        settings: { gospelEngineBaseUrl: "https://example.test" },
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    }),
    subscribe: () => () => {
      // No listeners in the fake store.
    },
    actions: {
      recordReview: (verseId: string, outcome: string): Promise<void> => {
        recorded.push({ verseId, outcome });
        return Promise.resolve();
      },
    },
  } as unknown as MemorizeStore;
  return { store, recorded };
}

const now = new Date("2026-02-01T00:00:00.000Z");

describe("toReviewPageVerses", () => {
  test("maps only the due verses to id, reference, and text, oldest due first", () => {
    const dueLater = record({
      verse: { id: "ether-12-27", reference: "Ether 12:27", text: "Weak things become strong" },
      nextReviewAt: "2026-01-20T00:00:00.000Z",
    });
    const dueEarlier = record({ nextReviewAt: "2026-01-10T00:00:00.000Z" });
    const notDue = record({
      verse: { id: "alma-32-21", reference: "Alma 32:21", text: "Faith is not knowledge" },
      nextReviewAt: "2026-03-01T00:00:00.000Z",
    });
    const unscheduled = record({
      verse: { id: "mosiah-2-17", reference: "Mosiah 2:17", text: "In the service of your God" },
    });
    const { store } = fakeStore([dueLater, notDue, dueEarlier, unscheduled]);
    expect(toReviewPageVerses(store, now)).toEqual([
      { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world..." },
      { id: "ether-12-27", reference: "Ether 12:27", text: "Weak things become strong" },
    ]);
  });

  test("returns an empty list when nothing is due", () => {
    const { store } = fakeStore([record({ nextReviewAt: "2026-03-01T00:00:00.000Z" }), record()]);
    expect(toReviewPageVerses(store, now)).toEqual([]);
  });
});

describe("reviewPageProps", () => {
  test("carries the due list the page renders", () => {
    const { store } = fakeStore([record({ nextReviewAt: "2026-01-15T00:00:00.000Z" })]);
    const props = reviewPageProps(store, now);
    expect(props.verses).toEqual([
      { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world..." },
    ]);
  });

  test("the remembered callback records a remembered review for the reported verse", () => {
    const { store, recorded } = fakeStore([]);
    reviewPageProps(store, now).onRememberedPress("ether-12-27");
    expect(recorded).toEqual([{ verseId: "ether-12-27", outcome: "remembered" }]);
  });

  test("the forgot callback records a forgot review for the reported verse", () => {
    const { store, recorded } = fakeStore([]);
    reviewPageProps(store, now).onForgotPress("alma-32-21");
    expect(recorded).toEqual([{ verseId: "alma-32-21", outcome: "forgot" }]);
  });
});
