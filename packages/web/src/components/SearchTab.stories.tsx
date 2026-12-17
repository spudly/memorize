import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import type { MemorizeStore, ScriptureDataSource } from "@emindray/client";

import { i18n } from "../locales/i18n";

import SearchTab from "./SearchTab";

/**
 * Stories for SearchTab (#211 tranche 24) — the search tab
 * host (#96): the tab owns only React state and renders
 * the client's VerseSearchPage; the search flow lives in
 * @emindray/client. Its deterministic states are the
 * pre-search renders — empty query, not searching, no
 * error, no results — with the demo flag crossing
 * unchanged, the contract the tab's own tests pin; the
 * post-search state is driven by the data source, doubled
 * here with an empty result set. The tab composes its
 * error copy through Lingui, so it renders inside the
 * same I18nProvider App mounts.
 */
const meta: Meta<typeof SearchTab> = {
  title: "Host/SearchTab",
  component: SearchTab,
};

export default meta;
type Story = StoryObj<typeof SearchTab>;

const emptyDataSource = {
  search: () => Promise.resolve([]),
} as unknown as ScriptureDataSource;

const emptyStore = {
  getState: () => ({ data: { verses: [] } }),
  actions: {
    addVerse: () => Promise.resolve(),
  },
} as unknown as MemorizeStore;

/** Before any search, on the demo data source: the settled page with the demo flag on. */
export const BeforeSearchDemo: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <SearchTab store={emptyStore} dataSource={emptyDataSource} usingDemo />
    </I18nProvider>
  ),
};

/** Before any search, on a live data source: the same settled page, demo flag off. */
export const BeforeSearchLive: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <SearchTab store={emptyStore} dataSource={emptyDataSource} usingDemo={false} />
    </I18nProvider>
  ),
};
