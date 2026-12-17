import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import type { MemorizeStore } from "@emindray/client";

import { i18n } from "../locales/i18n";

import VersesTab from "./VersesTab";

/**
 * Stories for VersesTab (#211 tranche 25) — the "my
 * verses" tab host (#96): a thin host over the client's
 * MyVersesPage; the tab maps each library entry to its
 * view-model (canonical drill href, pre-composed
 * next-review line only when a review is scheduled) and
 * the remove action stays with the store. The store is a
 * fixture double in the shape of the tab's own tests.
 * The tab composes its next-review copy through Lingui,
 * so it renders inside the same I18nProvider App mounts.
 * The passage is a short placeholder composed for these
 * stories, not scripture — verse text is user content in
 * the app, and the fixture only needs the entry's shape.
 */
const meta: Meta<typeof VersesTab> = {
  title: "Host/VersesTab",
  component: VersesTab,
};

export default meta;
type Story = StoryObj<typeof VersesTab>;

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
            drillRound: 2,
            drillPeeks: 0,
            reviewsCompleted: 1,
            nextReviewAt: "2026-11-08T00:00:00.000Z",
          },
        ];
  return {
    getState: () => ({ data: { verses } }),
    actions: {
      removeVerse: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

/** A library with a verse: its row renders with the pre-composed next-review line. */
export const WithVerses: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <VersesTab store={storeDouble()} />
    </I18nProvider>
  ),
};

/** An empty library: the page renders with no verses. */
export const EmptyLibrary: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <VersesTab store={storeDouble({ withVerse: false })} />
    </I18nProvider>
  ),
};
