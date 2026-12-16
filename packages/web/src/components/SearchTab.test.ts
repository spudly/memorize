/**
 * SearchTab tests for the web host (#96), in the web package's
 * node:test style with the module-mock pattern: the client's
 * VerseSearchPage is doubled by a recording stand-in and Lingui's
 * hook returns a pass-through i18n, while the search flow in
 * `@emindray/client` (`runSearchFlow`, `toSearchResultItems`,
 * `findVerseById`, `saveVerseHandled`) runs for real against a
 * fake store and a recording fake data source. The tab is then
 * server-rendered.
 *
 * The contract pinned here is what a server render can observe:
 * before any search the page renders settled — empty query, not
 * searching, no error, no results, hasSearched false — with the
 * demo flag crossing unchanged; pressing search runs the real
 * flow against the data source with the current query; and an add
 * press for an id that is not among the (still empty, pre-search)
 * results saves nothing. The post-search state is state-driven
 * and needs a DOM renderer, so it is not observable here — the
 * flow's own transitions are pinned by the client's searchFlow
 * suite.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import type { MemorizeStore, ScriptureDataSource, Verse } from "@emindray/client";

type PageProps = Record<string, unknown>;

const pageCapture = new Map<string, PageProps>();
function VerseSearchPageStub(props: PageProps): ReactNode {
  pageCapture.set("props", props);
  return createElement("div", null, "search-page");
}

const passThroughI18n = {
  _: (descriptor: { message: string }): string => descriptor.message,
};

mock.module("@emindray/client/VerseSearchPage", {
  exports: { VerseSearchPage: VerseSearchPageStub },
});
mock.module("@lingui/react", {
  exports: { useLingui: () => ({ i18n: passThroughI18n }) },
});

const { default: SearchTab } = await import("./SearchTab");

const searchCalls: string[] = [];
const foundVerses: Verse[] = [{ id: "alma-32-21", reference: "Alma 32:21", text: "faith is not certainty" }];
const fakeDataSource = {
  search: (query: string): Promise<Verse[]> => {
    searchCalls.push(query);
    return Promise.resolve(foundVerses);
  },
} as unknown as ScriptureDataSource;

const addedVerses: Verse[] = [];
const fakeStore = {
  getState: () => ({ data: { verses: [] } }),
  actions: {
    addVerse: (verse: Verse): Promise<void> => {
      addedVerses.push(verse);
      return Promise.resolve();
    },
  },
} as unknown as MemorizeStore;

const renderTab = (usingDemo: boolean): PageProps => {
  pageCapture.clear();
  const html = renderToString(
    createElement(SearchTab, { store: fakeStore, dataSource: fakeDataSource, usingDemo }),
  );
  assert.match(html, /search-page/);
  const props = pageCapture.get("props");
  assert.ok(props, "the search page was rendered");
  return props;
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the page renders settled before any search, with the demo flag crossing unchanged", () => {
  searchCalls.length = 0;
  const props = renderTab(true);
  assert.equal(props.query, "");
  assert.equal(props.isSearching, false);
  assert.equal(props.usingDemo, true);
  assert.equal(props.errorMessage, null);
  assert.deepEqual(props.results, []);
  assert.equal(props.hasSearched, false);
  assert.equal(typeof props.onQueryChange, "function");
  assert.equal(typeof props.onSearch, "function");
  assert.equal(typeof props.onAddVerse, "function");
  assert.deepEqual(searchCalls, [], "no search runs before the press");

  const liveProps = renderTab(false);
  assert.equal(liveProps.usingDemo, false, "a live data source reports usingDemo false");
});

await test("pressing search runs the flow against the data source with the current query", async () => {
  searchCalls.length = 0;
  const props = renderTab(false);
  (props.onSearch as () => void)();
  await flush();
  assert.deepEqual(searchCalls, [""], "the current (empty) query crosses to the data source");
});

await test("an add press for an unknown id saves nothing", async () => {
  addedVerses.length = 0;
  const props = renderTab(false);
  (props.onAddVerse as (verseId: string) => void)("not-a-result");
  await flush();
  assert.deepEqual(addedVerses, [], "findVerseById resolved no verse, so the store is untouched");
});
