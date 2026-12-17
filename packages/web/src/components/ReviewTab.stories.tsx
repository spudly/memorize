import type { Meta, StoryObj } from "@storybook/react";
import type { MemorizeStore } from "@emindray/client";

import ReviewTab from "./ReviewTab";

/**
 * Stories for ReviewTab (#211 tranche 24) — the review tab
 * host (#96): the spaced-repetition logic stays app-side
 * (dueVerses computes what is due at mount) and the
 * client's MemorizeReviewPage renders the heading, rows
 * and nothing-due empty state from the view-models. The
 * store is a fixture double in the shape of the tab's own
 * tests. The passage is a short placeholder composed for
 * these stories, not scripture — review text is user
 * content in the app, and the fixture only needs the
 * entry's shape.
 */
const meta: Meta<typeof ReviewTab> = {
  title: "Host/ReviewTab",
  component: ReviewTab,
};

export default meta;
type Story = StoryObj<typeof ReviewTab>;

function storeDouble(options: { withDueVerse?: boolean } = {}): MemorizeStore {
  const verses =
    options.withDueVerse === false
      ? []
      : [
          {
            verse: {
              id: "practice-passage-1",
              reference: "Practice Passage 1",
              text: "The old lighthouse keeper climbed the spiral stairs each evening.",
            },
            status: "memorized",
            addedAt: "2026-11-01T00:00:00.000Z",
            drillRound: 7,
            drillPeeks: 0,
            reviewsCompleted: 1,
            nextReviewAt: "2026-11-02T00:00:00.000Z",
          },
        ];
  return {
    getState: () => ({ data: { verses } }),
    actions: {
      recordReview: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

/** One verse due: its row renders with the remembered / forgot actions. */
export const VerseDue: Story = {
  render: () => <ReviewTab store={storeDouble()} />,
};

/** An empty library: the page's nothing-due empty state. */
export const NothingDue: Story = {
  render: () => <ReviewTab store={storeDouble({ withDueVerse: false })} />,
};
