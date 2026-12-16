import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import type { MemorizeStore } from "@emindray/client";

import { i18n } from "../locales/i18n";

import DrillScreen from "./DrillScreen";

/**
 * Stories for DrillScreen (#211 tranche 20) — the native
 * memorization session screen (#49): the engine (tokenizing,
 * blank selection, grading, persistence) stays in the screen
 * and @emindray/client, and the rendered surface is the shared
 * MemorizationSessionPage driven through props. The store is
 * a fixture double in the shape of the screen's own Jest
 * tests, so the states are deterministic.
 *
 * The passage is a short placeholder composed for these
 * stories, not scripture — the same fixture the
 * MemorizationSessionPage stories use: memorization text is
 * user content in the app, and the fixture only needs the
 * drill's shape.
 */
const meta: Meta<typeof DrillScreen> = {
  title: "Host/DrillScreen",
  component: DrillScreen,
};

export default meta;
type Story = StoryObj<typeof DrillScreen>;

const PASSAGE_TEXT =
  "The old lighthouse keeper climbed the spiral stairs each evening, carrying a lantern and a worn notebook, and wrote down the weather before lighting the lamp.";

function storeDouble(options: { drillRound?: number; withVerse?: boolean } = {}): MemorizeStore {
  const verses =
    options.withVerse === false
      ? []
      : [
          {
            verse: { id: "practice-passage-1", reference: "Practice Passage 1", text: PASSAGE_TEXT },
            status: "learning",
            addedAt: "2026-11-01T00:00:00.000Z",
            drillRound: options.drillRound ?? 0,
            drillPeeks: 0,
            reviewsCompleted: 0,
          },
        ];
  return {
    getState: () => ({ data: { verses, settings: {}, updatedAt: "" } }),
    actions: {
      setDrillProgress: () => Promise.resolve(),
      completeDrill: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

const noop = () => {
  /* noop */
};

function Screen({ store, verseId }: { store: MemorizeStore; verseId: string }) {
  return (
    <I18nProvider i18n={i18n}>
      <DrillScreen store={store} verseId={verseId} onBack={noop} />
    </I18nProvider>
  );
}

/** Round one: the full passage shows so it can be read before the cloze begins. */
export const FirstRound: Story = {
  render: () => <Screen store={storeDouble()} verseId="practice-passage-1" />,
};

/** A later round: the entry's saved round drives the blank set. */
export const LaterRound: Story = {
  render: () => <Screen store={storeDouble({ drillRound: 3 })} verseId="practice-passage-1" />,
};

/** A missing verse: the session page's not-found branch. */
export const VerseNotFound: Story = {
  render: () => <Screen store={storeDouble({ withVerse: false })} verseId="practice-passage-1" />,
};
