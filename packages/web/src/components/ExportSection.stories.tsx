import type { Meta, StoryObj } from "@storybook/react";
import { createEmptyAppData, type MemorizeStore } from "@emindray/client";

import ExportSection from "./ExportSection";

/**
 * Stories for ExportSection (#211 tranche 24) — the data
 * export block rendered in Settings for every user (#149
 * T4): the payload is local-first, so the section renders
 * the same whether the library is empty or holds verses;
 * only the downloaded JSON differs. The store is a fixture
 * double in the shape of the section's own tests, holding
 * the client's real empty app data or one verse entry.
 */
const meta: Meta<typeof ExportSection> = {
  title: "Host/ExportSection",
  component: ExportSection,
};

export default meta;
type Story = StoryObj<typeof ExportSection>;

function storeDouble(options: { withVerse?: boolean } = {}): MemorizeStore {
  const data = createEmptyAppData();
  if (options.withVerse !== false) {
    data.verses = [
      {
        verse: {
          id: "practice-passage-1",
          reference: "Practice Passage 1",
          text: "The old lighthouse keeper climbed the spiral stairs each evening.",
        },
        status: "learning",
        addedAt: "2026-11-01T00:00:00.000Z",
        drillRound: 2,
        drillPeeks: 0,
        reviewsCompleted: 1,
      },
    ];
  }
  return {
    getState: () => ({ data }),
  } as unknown as MemorizeStore;
}

/** A library with a verse: the section with its export action, no alert. */
export const WithLibraryData: Story = {
  render: () => <ExportSection store={storeDouble()} />,
};

/** An empty library: the same section — the export is local data, signed in or not. */
export const EmptyLibrary: Story = {
  render: () => <ExportSection store={storeDouble({ withVerse: false })} />,
};
