import type { Meta, StoryObj } from "@storybook/react";
import type { MemorizeStore } from "@emindray/client";

import VersesScreen from "./VersesScreen";

/**
 * Stories for VersesScreen (#211 tranche 22) — the "My
 * verses" tab host (#49): a thin host over the MyVersesPage
 * in @emindray/client, driven entirely through the store —
 * the verses mapped through the verses page model (each row
 * carrying its canonical drill href and, when a review is
 * scheduled, its pre-composed next-review line) and the
 * remove mutation. The store is a fixture double in the
 * shape of the screen's own tests.
 *
 * The passages are short placeholders composed for these
 * stories, not scripture — the same convention as the
 * ReviewScreen stories: memorization text is user content
 * in the app, and the fixture only needs the list's shape.
 */
const meta: Meta<typeof VersesScreen> = {
  title: "Host/VersesScreen",
  component: VersesScreen,
};

export default meta;
type Story = StoryObj<typeof VersesScreen>;

function storeDouble(options: { withVerses?: boolean } = {}): MemorizeStore {
  const verses =
    options.withVerses === false
      ? []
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
            nextReviewAt: "2026-12-20T00:00:00.000Z",
          },
          {
            verse: {
              id: "practice-passage-2",
              reference: "Practice Passage 2",
              text: "The ferry crossed the harbor at dawn, before the gulls woke.",
            },
            status: "memorized",
            addedAt: "2026-11-02T00:00:00.000Z",
            drillRound: 3,
            drillPeeks: 1,
            reviewsCompleted: 5,
          },
        ];
  return {
    getState: () => ({ data: { verses, settings: {}, updatedAt: "2026-11-01T00:00:00.000Z" } }),
    actions: {
      removeVerse: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

/** The verses tab with two passages in the library, one with a review scheduled. */
export const WithVerses: Story = {
  render: () => <VersesScreen store={storeDouble()} />,
};

/** An empty library: the page's empty state renders instead of rows. */
export const EmptyLibrary: Story = {
  render: () => <VersesScreen store={storeDouble({ withVerses: false })} />,
};
