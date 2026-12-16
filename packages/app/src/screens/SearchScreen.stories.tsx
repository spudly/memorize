import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import type { MemorizeStore, ScriptureDataSource } from "@emindray/client";

import { i18n } from "../locales/i18n";

import SearchScreen from "./SearchScreen";

/**
 * Stories for SearchScreen (#211 tranche 21) — the search
 * tab host (#49): the screen owns only React state (query,
 * results, error, busy, searched) and drives the
 * VerseSearchPage in @emindray/client through props; the
 * search itself runs through the client search flow against
 * the given data source. The store and data source are
 * fixture doubles in the shape of the screen's own Jest
 * tests, so the stories cover the state the screen opens
 * in — an empty query, no search run yet — against the real
 * data source and against the demo one. Results only appear
 * after a search resolves, so they are the page's own story
 * territory. The screen translates through Lingui, so each
 * story renders inside the provider App supplies.
 */
const meta: Meta<typeof SearchScreen> = {
  title: "Host/SearchScreen",
  component: SearchScreen,
};

export default meta;
type Story = StoryObj<typeof SearchScreen>;

function storeDouble(): MemorizeStore {
  return {
    getState: () => ({
      data: {
        verses: [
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
        ],
        settings: {},
        updatedAt: "2026-11-01T00:00:00.000Z",
      },
    }),
    actions: {
      addVerse: () => Promise.resolve(),
    },
  } as unknown as MemorizeStore;
}

const dataSourceDouble: ScriptureDataSource = {
  search: () => Promise.resolve([]),
  getVerse: () => Promise.reject(new Error("No verse in the fixture data source.")),
};

function Screen({ usingDemo }: { usingDemo: boolean }) {
  return (
    <I18nProvider i18n={i18n}>
      <SearchScreen store={storeDouble()} dataSource={dataSourceDouble} usingDemo={usingDemo} />
    </I18nProvider>
  );
}

/** The search tab as it opens, backed by the real data source. */
export const Default: Story = {
  render: () => <Screen usingDemo={false} />,
};

/** The search tab as it opens on the demo data source, as the screen flags it. */
export const UsingDemoData: Story = {
  render: () => <Screen usingDemo />,
};
