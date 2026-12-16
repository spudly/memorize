/**
 * DrillView tests for the web host (#96 / #149), in the web
 * package's node:test style with the module-mock pattern: the
 * shared MemorizationSessionPage is doubled by a recording
 * stand-in and Lingui's hook returns a pass-through i18n, while
 * the drill engine in `@emindray/client` (tokenize,
 * blankedIndices, BLANK_FRACTIONS) runs for real against a fake
 * store. The view is then server-rendered.
 *
 * The contract pinned here is what a server render can observe:
 * a missing verse renders the page's not-found state wired to
 * onBack; a found verse renders the ready state with the verse's
 * reference, the persisted round and round count, no feedback,
 * the final-round flag off mid-drill, and the session words —
 * every token in order, the round's blanked indices carrying a
 * blank with revealed mirroring the (empty) revealed set, and
 * every other word bare. The interaction handlers (peek /
 * advance) are state- and effect-driven and need a DOM renderer,
 * so they are pinned only as wired functions here.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { blankedIndices, type MemorizeStore } from "@emindray/client";

type PageProps = Record<string, unknown>;

const pageCapture = new Map<string, PageProps>();
function MemorizationSessionPageStub(props: PageProps): ReactNode {
  pageCapture.set("props", props);
  return createElement("div", null, "session-page");
}

const passThroughI18n = {
  _: (descriptor: { message: string }): string => descriptor.message,
};

mock.module("@emindray/client/MemorizationSessionPage", {
  exports: { MemorizationSessionPage: MemorizationSessionPageStub },
});
mock.module("@lingui/react", {
  exports: { useLingui: () => ({ i18n: passThroughI18n }) },
});

const { default: DrillView } = await import("./DrillView");

const VERSE_TEXT = "one two three four five six seven eight nine ten";

const storeWithVerse = (drillRound: number): MemorizeStore =>
  ({
    getState: () => ({
      data: {
        verses: [
          {
            verse: { id: "v-1", reference: "Ether 12:27", text: VERSE_TEXT },
            status: "learning",
            addedAt: "2026-12-01T00:00:00.000Z",
            drillRound,
            drillPeeks: 0,
            reviewsCompleted: 0,
          },
        ],
      },
    }),
    actions: {
      setDrillProgress: (): Promise<void> => Promise.resolve(),
      completeDrill: (): Promise<void> => Promise.resolve(),
    },
  }) as unknown as MemorizeStore;

const emptyStore = (): MemorizeStore =>
  ({
    getState: () => ({ data: { verses: [] } }),
    actions: {},
  }) as unknown as MemorizeStore;

await test("a missing verse renders the session page's not-found state wired to onBack", () => {
  pageCapture.clear();
  const onBack = (): void => {};
  renderToString(createElement(DrillView, { store: emptyStore(), verseId: "nope", onBack }));
  const props = pageCapture.get("props");
  assert.ok(props, "the session page was rendered");
  assert.equal(props.state, "not-found");
  assert.equal(props.onBack, onBack);
});

await test("a found verse renders the ready state at its persisted round with the engine's blanks", () => {
  pageCapture.clear();
  const onBack = (): void => {};
  renderToString(createElement(DrillView, { store: storeWithVerse(2), verseId: "v-1", onBack }));
  const props = pageCapture.get("props");
  assert.ok(props, "the session page was rendered");
  assert.equal(props.state, "ready");
  assert.equal(props.reference, "Ether 12:27");
  assert.equal(props.roundIndex, 2);
  assert.equal(props.roundCount, 7);
  assert.equal(props.feedback, null);
  assert.equal(props.isFinalRound, false);
  assert.equal(props.onBack, onBack);
  assert.equal(typeof props.onBlankReveal, "function");
  assert.equal(typeof props.onAdvance, "function");

  const words = props.words as { text: string; blank?: { revealed: boolean } }[];
  assert.deepEqual(
    words.map((word) => word.text),
    VERSE_TEXT.split(" "),
    "every token crosses in order",
  );
  const expectedBlanks = blankedIndices(words.length, 2, "v-1");
  assert.equal(expectedBlanks.size, 3, "round 2 blanks 35% of ten words, floored");
  for (const [index, word] of words.entries()) {
    if (expectedBlanks.has(index)) {
      assert.deepEqual(word.blank, { revealed: false }, `word ${index} is an unrevealed blank`);
    } else {
      assert.equal(word.blank, undefined, `word ${index} is bare`);
    }
  }
});

await test("round zero blanks nothing and the final round flags isFinalRound", () => {
  pageCapture.clear();
  renderToString(
    createElement(DrillView, { store: storeWithVerse(0), verseId: "v-1", onBack: () => {} }),
  );
  const first = pageCapture.get("props");
  assert.ok(first);
  const firstWords = first.words as { blank?: unknown }[];
  assert.ok(
    firstWords.every((word) => word.blank === undefined),
    "round 0 has no blanks",
  );
  assert.equal(first.isFinalRound, false);

  pageCapture.clear();
  renderToString(
    createElement(DrillView, { store: storeWithVerse(6), verseId: "v-1", onBack: () => {} }),
  );
  const last = pageCapture.get("props");
  assert.ok(last);
  assert.equal(last.roundIndex, 6);
  assert.equal(last.isFinalRound, true);
});
