import type { Meta, StoryObj } from "@storybook/react";
import type { MemorizeStore } from "@emindray/client";

import ReviewScreen from "./ReviewScreen";

/**
 * Stories for ReviewScreen (#211 tranche 21) — the review
 * tab host (#49): a thin host over the MemorizeReviewPage in
 * @emindray/client, driven entirely through the props
 * reviewPageModel composes from the store — the due list
 * (spaced-repetition computation stays app-side) and the two
 * outcome callbacks. The store is a fixture double in the
 * shape of the screen's own tests, so the states are
 * deterministic: the screen stamps its own "now" at render,
 * so due entries carry a long-past nextReviewAt and the
 * not-yet-due entry a far-future one.
 *
 * The passages are short placeholders composed for these
 * stories, not scripture — the same convention as the
 * DrillScreen stories: memorization text is user content in
 * the app, and the fixture only needs the review list's
 * shape.
 */
const meta: Meta<typeof ReviewScreen> = {
  title: "Host/ReviewScreen",
  component: ReviewScreen,
};

export default meta;
type Story = StoryObj<typeof ReviewScreen>;

function entry(id: string, text: string, nextReviewAt: string, reviewsCompleted: number) {
  return {
    verse: { id, reference: `Practice Passage ${id.slice(-1)}`, text },
    status: "learning",
    addedAt: "2026-11-01T00:00:00.000Z",
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted,
    nextReviewAt,
  };
}

const DUE_VERSES = [
  entry(
    "practice-passage-1",
    "The old lighthouse keeper climbed the spiral stairs each evening.",
    "2020-01-01T00:00:00.000Z",
    1,
  ),
  entry(
    "practice-passage-2",
    "The ferry crossed the harbor at dawn, before the gulls woke.",
    "2020-01-02T00:00:00.000Z",
    2,
  ),
];

const NOT_DUE_VERSES = [
  entry(
    "practice-passage-1",
    "The old lighthouse keeper climbed the spiral stairs each evening.",
    "2999-01-01T00:00:00.000Z",
    0,
  ),
];

function storeDouble(options: { withDueVerses?: boolean } = {}): MemorizeStore {
  const verses = options.withDueVerses === false ? NOT_DUE_VERSES : DUE_VERSES;
  return {
    getState: () => ({ data: { verses, settings: {}, updatedAt: "" } }),
    actions: {
      recordReview: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

/** The review tab with two passages due for review. */
export const WithDueVerses: Story = {
  render: () => <ReviewScreen store={storeDouble()} />,
};

/** Nothing due: the library's only entry is scheduled far in the future. */
export const NothingDue: Story = {
  render: () => <ReviewScreen store={storeDouble({ withDueVerses: false })} />,
};
