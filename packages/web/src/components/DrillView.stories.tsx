import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import type { MemorizeStore } from "@emindray/client";

import { i18n } from "../locales/i18n";

import DrillView from "./DrillView";

/**
 * Stories for DrillView (#211 tranche 23) — the memorization
 * session view (#96): the session engine (tokenizing, blank
 * selection, grading, persistence) stays in the view and
 * @emindray/client, and the rendered surface is the shared
 * MemorizationSessionPage driven through props. The store
 * is a fixture double in the shape of the view's own tests.
 * The view renders inside the same I18nProvider App mounts,
 * because it composes its save-failure copy through Lingui.
 *
 * The passage is a short placeholder composed for these
 * stories, not scripture — the same convention as the
 * VersesScreen stories: memorization text is user content
 * in the app, and the fixture only needs the session's
 * shape.
 */
const meta: Meta<typeof DrillView> = {
  title: "Host/DrillView",
  component: DrillView,
};

export default meta;
type Story = StoryObj<typeof DrillView>;

const noop = () => {
  /* noop */
};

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
          },
        ];
  return {
    getState: () => ({ data: { verses, settings: {}, updatedAt: "2026-11-01T00:00:00.000Z" } }),
    actions: {
      setDrillProgress: () => Promise.resolve(),
      completeDrill: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

/** A found verse: the ready session at its persisted round, with that round's blanks. */
export const VerseFound: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <DrillView store={storeDouble()} verseId="practice-passage-1" onBack={noop} />
    </I18nProvider>
  ),
};

/** A missing verse: the session page's not-found branch, wired to onBack. */
export const VerseNotFound: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <DrillView store={storeDouble({ withVerse: false })} verseId="practice-passage-1" onBack={noop} />
    </I18nProvider>
  ),
};
