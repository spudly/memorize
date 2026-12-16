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

function storeDouble(options: { withDueVerses?: boolean } = {}): MemorizeStore {
  const verses =
    options.withDueVerses === false
      ? [
          {
            verse: {
              id: "practice-passage-1",
              reference: "Practice Passage 1",
              text: "The old lighthouse keeper climbed the spiral stairs each evening.",
            },
            status: "learning",
            addedAt: "2026-11-01T00:00:00.000Z",
            drillRound: 0,
            drillPeeks: 0,
            reviewsCompleted: 0,
            nextReviewAt: "2999-01-01T00:00:00.000Z",
          },
        ]
      : [
          {
            verse: {
              id: "practice-passage-1",
              reference: "Practice Passage 1",
              text: "The old lighthouse keeper climbed the spiral stairs each evening.",
            },
            status: "learning",
            addedAt: "2026-11-01T00:00:00.000Z",
            drillRound: 0,
            drillPeeks: 0,
            reviewsCompleted: 1,
            nextReviewAt: "2020-01-01T00:00:00.000Z",
          },
          {
            verse: {
              id: "practice-passage-2",
              reference: "Practice Passage 2",
              text: "The ferry crossed the harbor at dawn, before the gulls woke.",
            },
            status: "learning",
            addedAt: "2026-11-02T00:00:00.000Z",
            drillRound: 0,
            drillPeeks: 0,
            reviewsCompleted: 2,
            nextReviewAt: "2020-01-02T00:00:00.000Z",
          },
        ];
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
