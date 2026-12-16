import type { Meta, StoryObj } from "@storybook/react";
import type { MemorizeStore } from "@emindray/client";

import ExportSection from "./ExportSection";

/**
 * Stories for ExportSection (#211 tranche 20) — the data
 * export block (#149 T4) rendered in Settings for every user,
 * signed in or not, because the data is local first: title,
 * description, and the export action that shares the store's
 * serialized data export through the native Share sheet. The
 * store is a fixture double in the shape of the section's own
 * Jest tests. The section translates through the app i18n
 * singleton directly, so no provider wrapper is needed.
 */
const meta: Meta<typeof ExportSection> = {
  title: "Host/ExportSection",
  component: ExportSection,
};

export default meta;
type Story = StoryObj<typeof ExportSection>;

function storeDouble(options: { withVerse?: boolean } = {}): MemorizeStore {
  const verses =
    options.withVerse === false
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
            reviewsCompleted: 0,
          },
        ];
  return {
    getState: () => ({
      data: { verses, settings: {}, updatedAt: "2026-11-01T00:00:00.000Z" },
    }),
  } as unknown as MemorizeStore;
}

/** The section as Settings renders it for a library with verses to export. */
export const Default: Story = {
  render: () => <ExportSection store={storeDouble()} />,
};

/** An empty library: the export is still offered — the data is local first. */
export const EmptyLibrary: Story = {
  render: () => <ExportSection store={storeDouble({ withVerse: false })} />,
};
