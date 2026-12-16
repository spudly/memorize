/**
 * Contract test for LazySlot (memorize #185), following the
 * client contract tests' pattern: the slot is called directly
 * and the element tree it returns is inspected — the internal
 * ChunkErrorBoundary wrapping a Suspense whose fallback is the
 * neutral skeleton panel (marked busy, a large box bone, three
 * text lines, a second box bone), the children crossing into
 * the Suspense unchanged, and the caller's reload recovery
 * forwarding to the boundary only when supplied ARE the
 * rendered contract, observable without reading source.
 *
 * The slot is imported from source, with "@spudly/ui" redirected
 * to the local spudlyUiStub by the client Jest project's
 * moduleNameMapper (see jest.config.cjs at the repo root) — the
 * stub's skeleton components are the fallback's bones. The
 * boundary is the real `./ChunkErrorBoundary` the slot composes.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { Suspense } from "react";

import { ChunkErrorBoundary } from "./ChunkErrorBoundary";
import { LazySlot, type LazySlotProps } from "./LazySlot";
import { BoxSkeleton, SkeletonPanel, TextSkeleton } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  assert.ok(item !== undefined, `expected an element at index ${String(index)}`);
  return item;
}

function renderSlot(props: LazySlotProps): TestElement {
  return LazySlot(props);
}

test("the slot renders its internal ChunkErrorBoundary around everything", () => {
  const tree = renderSlot({ children: "LAZY CONTENT" });
  assert.equal(tree.type, ChunkErrorBoundary);
});

test("the boundary carries no reload recovery when the caller supplies none", () => {
  const tree = renderSlot({ children: "LAZY CONTENT" });
  assert.equal("onReload" in tree.props, false, "the boundary's own default recovery applies");
});

test("a supplied onReload forwards to the boundary verbatim", () => {
  const onReload = (): void => undefined;
  const tree = renderSlot({ children: "LAZY CONTENT", onReload });
  assert.equal(tree.props.onReload, onReload);
});

test("inside the boundary a Suspense renders the children unchanged", () => {
  const tree = renderSlot({ children: "LAZY CONTENT" });
  const suspense = tree.props.children as TestElement;
  assert.equal(suspense.type, Suspense);
  assert.equal(suspense.props.children, "LAZY CONTENT");
});

test("the Suspense fallback is the busy skeleton panel with the neutral bones in order", () => {
  const tree = renderSlot({ children: "LAZY CONTENT" });
  const suspense = tree.props.children as TestElement;
  const fallback = suspense.props.fallback as TestElement;
  assert.equal(fallback.type, SkeletonPanel);
  assert.deepEqual(
    fallback.props.accessibilityState,
    { busy: true },
    "the fallback region is marked busy while the chunk loads (#278)",
  );
  const bones = fallback.props.children as TestElement[];
  assert.equal(bones.length, 3);
  assert.equal(at(bones, 0).type, BoxSkeleton);
  assert.equal(at(bones, 0).props.height, 120, "the large box bone leads");
  assert.equal(at(bones, 1).type, TextSkeleton);
  assert.equal(at(bones, 1).props.lines, 3, "three text lines follow");
  assert.equal(at(bones, 2).type, BoxSkeleton);
  assert.equal(at(bones, 2).props.height, 80, "the second box bone closes the fallback");
});
