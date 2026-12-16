/**
 * VersesTab tests for the web host (#96), in the web package's
 * node:test style with the module-mock pattern: the client's
 * MyVersesPage is doubled by a recording stand-in and Lingui's
 * hook returns an interpolating pass-through i18n, while the
 * tab's mapping runs for real against a fake store. The tab is
 * then server-rendered.
 *
 * The contract pinned here is what a server render can observe:
 * each library entry crosses to the page as an {id, drillHref,
 * reference, text, status} view-model whose drill href is the
 * canonical `/drill/<id>` path with the id percent-encoded; the
 * next-review line crosses pre-composed with the locale date
 * only when the entry has a scheduled review (the key is absent
 * otherwise, per the page's contract); an empty library yields
 * an empty list; and a remove press reaches the store action
 * for the pressed id, with a rejected save swallowed (the
 * removal is applied in memory before persistence and this
 * surface has no error channel).
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import type { MemorizeStore } from "@emindray/client";

type PageProps = Record<string, unknown>;

const pageCapture = new Map<string, PageProps>();
function MyVersesPageStub(props: PageProps): ReactNode {
  pageCapture.set("props", props);
  return createElement("div", null, "my-verses-page");
}

const passThroughI18n = {
  locale: "en-US",
  _: (descriptor: { message: string; values?: { date: string } }): string =>
    descriptor.values
      ? descriptor.message.replace("{date}", descriptor.values.date)
      : descriptor.message,
};

mock.module("@emindray/client/MyVersesPage", {
  exports: { MyVersesPage: MyVersesPageStub },
});
mock.module("@lingui/react", {
  exports: { useLingui: () => ({ i18n: passThroughI18n }) },
});

const { default: VersesTab } = await import("./VersesTab");

type VerseEntry = {
  verse: { id: string; reference: string; text: string };
  status: string;
  nextReviewAt?: string;
};

const entry = (id: string, nextReviewAt?: string): VerseEntry => ({
  verse: { id, reference: `Ref ${id}`, text: `text ${id}` },
  status: "learning",
  ...(nextReviewAt === undefined ? null : { nextReviewAt }),
});

const removeCalls: string[] = [];
let removeBehavior: () => Promise<void> = () => Promise.resolve();

const storeWith = (verses: VerseEntry[]): MemorizeStore =>
  ({
    getState: () => ({ data: { verses } }),
    actions: {
      removeVerse: (verseId: string): Promise<void> => {
        removeCalls.push(verseId);
        return removeBehavior();
      },
    },
  }) as unknown as MemorizeStore;

const renderTab = (store: MemorizeStore): PageProps => {
  pageCapture.clear();
  const html = renderToString(createElement(VersesTab, { store }));
  assert.match(html, /my-verses-page/);
  const props = pageCapture.get("props");
  assert.ok(props, "the my-verses page was rendered");
  return props;
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("entries cross as view-models with canonical encoded drill hrefs", () => {
  removeCalls.length = 0;
  const props = renderTab(storeWith([entry("john-3-16"), entry("1 Nephi 3:7")]));
  assert.deepEqual(props.verses, [
    {
      id: "john-3-16",
      drillHref: "/drill/john-3-16",
      reference: "Ref john-3-16",
      text: "text john-3-16",
      status: "learning",
    },
    {
      id: "1 Nephi 3:7",
      drillHref: "/drill/1%20Nephi%203%3A7",
      reference: "Ref 1 Nephi 3:7",
      text: "text 1 Nephi 3:7",
      status: "learning",
    },
  ]);
  assert.equal(typeof props.onRemoveVerse, "function");
});

await test("the next-review label crosses only for entries with a scheduled review", () => {
  const when = "2027-01-15T12:00:00.000Z";
  const props = renderTab(storeWith([entry("scheduled", when), entry("unscheduled")]));
  const items = props.verses as Record<string, unknown>[];
  assert.equal(items.length, 2);
  assert.equal(
    items[0]?.nextReviewLabel,
    `Next review: ${new Date(when).toLocaleDateString("en-US")}`,
    "the label is pre-composed with the locale date",
  );
  assert.ok(items[1] && !("nextReviewLabel" in items[1]), "no key at all when nothing is scheduled");
});

await test("an empty library renders the page with no verses", () => {
  const props = renderTab(storeWith([]));
  assert.deepEqual(props.verses, []);
});

await test("a remove press reaches the store action for the pressed verse id", async () => {
  removeCalls.length = 0;
  removeBehavior = () => Promise.resolve();
  const props = renderTab(storeWith([]));
  (props.onRemoveVerse as (verseId: string) => void)("v-9");
  await flush();
  assert.deepEqual(removeCalls, ["v-9"]);
});

await test("a rejected removeVerse is swallowed — no throw, no unhandled rejection", async () => {
  removeCalls.length = 0;
  removeBehavior = () => Promise.reject(new Error("save failed"));
  const props = renderTab(storeWith([]));
  (props.onRemoveVerse as (verseId: string) => void)("v-1");
  await flush();
  assert.deepEqual(removeCalls, ["v-1"], "the press still reached the store action");
});
