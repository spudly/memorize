/**
 * ReviewTab tests for the web host (#96), in the web package's
 * node:test style with the module-mock pattern: the client's
 * MemorizeReviewPage is doubled by a recording stand-in, while
 * the real `dueVerses` spaced-repetition filter in
 * `@emindray/client` runs against a fake store. The tab is then
 * server-rendered.
 *
 * The contract pinned here is what a server render can observe:
 * the page receives exactly the verses due at mount — overdue and
 * due-now verses, oldest first, mapped to {id, reference, text}
 * view-models — while future and unscheduled verses stay out; an
 * empty library yields an empty list; and the remembered / forgot
 * presses record the outcome through the store action for the
 * pressed verse id, with a rejected save swallowed (the outcome
 * is applied in memory before persistence and this surface has no
 * error channel).
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import type { MemorizeStore } from "@emindray/client";

type PageProps = Record<string, unknown>;

const pageCapture = new Map<string, PageProps>();
function MemorizeReviewPageStub(props: PageProps): ReactNode {
  pageCapture.set("props", props);
  return createElement("div", null, "review-page");
}

mock.module("@emindray/client/MemorizeReviewPage", {
  exports: { MemorizeReviewPage: MemorizeReviewPageStub },
});

const { default: ReviewTab } = await import("./ReviewTab");

type VerseEntry = {
  verse: { id: string; reference: string; text: string };
  status: string;
  addedAt: string;
  drillRound: number;
  drillPeeks: number;
  reviewsCompleted: number;
  nextReviewAt?: string;
};

const entry = (id: string, nextReviewAt?: string): VerseEntry => ({
  verse: { id, reference: `Ref ${id}`, text: `text ${id}` },
  status: "memorized",
  addedAt: "2026-11-01T00:00:00.000Z",
  drillRound: 7,
  drillPeeks: 0,
  reviewsCompleted: 1,
  ...(nextReviewAt === undefined ? null : { nextReviewAt }),
});

const reviewCalls: { verseId: string; outcome: string }[] = [];
let reviewBehavior: () => Promise<void> = () => Promise.resolve();

const storeWith = (verses: VerseEntry[]): MemorizeStore =>
  ({
    getState: () => ({ data: { verses } }),
    actions: {
      recordReview: (verseId: string, outcome: string): Promise<void> => {
        reviewCalls.push({ verseId, outcome });
        return reviewBehavior();
      },
    },
  }) as unknown as MemorizeStore;

const renderTab = (store: MemorizeStore): PageProps => {
  pageCapture.clear();
  const html = renderToString(createElement(ReviewTab, { store }));
  assert.match(html, /review-page/);
  const props = pageCapture.get("props");
  assert.ok(props, "the review page was rendered");
  return props;
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("the page receives exactly the due verses, oldest first, as view-models", () => {
  reviewCalls.length = 0;
  const past = new Date(Date.now() - 60_000).toISOString();
  const older = new Date(Date.now() - 3_600_000).toISOString();
  const future = new Date(Date.now() + 3_600_000).toISOString();
  const props = renderTab(
    storeWith([entry("future", future), entry("recent", past), entry("unscheduled"), entry("oldest", older)]),
  );
  assert.deepEqual(props.verses, [
    { id: "oldest", reference: "Ref oldest", text: "text oldest" },
    { id: "recent", reference: "Ref recent", text: "text recent" },
  ]);
  assert.equal(typeof props.onRememberedPress, "function");
  assert.equal(typeof props.onForgotPress, "function");
});

await test("an empty library renders the page with no verses", () => {
  const props = renderTab(storeWith([]));
  assert.deepEqual(props.verses, []);
});

await test("remembered and forgot presses record their outcome for the pressed verse", async () => {
  reviewCalls.length = 0;
  reviewBehavior = () => Promise.resolve();
  const props = renderTab(storeWith([]));
  (props.onRememberedPress as (verseId: string) => void)("v-9");
  (props.onForgotPress as (verseId: string) => void)("v-4");
  await flush();
  assert.deepEqual(reviewCalls, [
    { verseId: "v-9", outcome: "remembered" },
    { verseId: "v-4", outcome: "forgot" },
  ]);
});

await test("a rejected recordReview is swallowed — no throw, no unhandled rejection", async () => {
  reviewCalls.length = 0;
  reviewBehavior = () => Promise.reject(new Error("save failed"));
  const props = renderTab(storeWith([]));
  (props.onRememberedPress as (verseId: string) => void)("v-1");
  (props.onForgotPress as (verseId: string) => void)("v-1");
  await flush();
  assert.equal(reviewCalls.length, 2, "both presses still reached the store action");
});
