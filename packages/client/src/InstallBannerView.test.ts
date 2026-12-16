/**
 * Contract test for InstallBannerView (memorize #185), following
 * the client contract tests' pattern: the view is called directly
 * and the FixedActionBanner element it returns is inspected —
 * the top positioning, the message row (the message text followed
 * by one inline TextLink per app-store link, each a real link
 * carrying its href and keyed by it), the dismiss intent wired
 * through with the voice default for its aria label until the
 * host overrides it, and the pinning crossing only when supplied
 * ARE the rendered contract, observable without reading source.
 *
 * The view is imported from source, with "@spudly/ui" redirected
 * to the local spudlyUiStub by the client Jest project's
 * moduleNameMapper (see jest.config.cjs at the repo root) — the
 * stub's `useVoice` carries the DS voice default for the dismiss
 * label ("Dismiss").
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { InstallBannerView, type InstallBannerViewProps } from "./InstallBannerView";
import { FixedActionBanner, Row, Text, TextLink } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  key: string | null;
  props: Record<string, unknown>;
};

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  assert.ok(item !== undefined, `expected an element at index ${String(index)}`);
  return item;
}

const LINKS = [
  { label: "App Store", href: "https://apps.example/ios" },
  { label: "Google Play", href: "https://play.example/android" },
];

function baseProps(overrides: Partial<InstallBannerViewProps> = {}): InstallBannerViewProps {
  return {
    message: "Get the app:",
    links: LINKS,
    onDismiss: () => {},
    ...overrides,
  };
}

function renderBanner(overrides: Partial<InstallBannerViewProps> = {}): TestElement {
  return InstallBannerView(baseProps(overrides));
}

test("the view renders the DS FixedActionBanner pinned to the top", () => {
  const tree = renderBanner();
  assert.equal(tree.type, FixedActionBanner);
  assert.equal(tree.props.position, "top");
});

test("the message row leads with the message text, then one link per store link", () => {
  const row = renderBanner().props.message as TestElement;
  assert.equal(row.type, Row);
  assert.equal(row.props.middle, true);
  assert.equal(row.props.wrap, true);
  assert.equal(row.props.gap, "s");
  const parts = row.props.children as unknown[];
  assert.equal(parts.length, 2, "the text and the mapped links array");
  const text = parts[0] as TestElement;
  assert.equal(text.type, Text);
  assert.equal(text.props.children, "Get the app:");
  const links = parts[1] as TestElement[];
  assert.equal(links.length, 2);
  assert.equal(at(links, 0).type, TextLink);
  assert.equal(at(links, 0).props.href, "https://apps.example/ios");
  assert.equal(at(links, 0).props.children, "App Store");
  assert.equal(at(links, 0).key, "https://apps.example/ios", "each link is keyed by its href");
  assert.equal(at(links, 1).type, TextLink);
  assert.equal(at(links, 1).props.href, "https://play.example/android");
  assert.equal(at(links, 1).props.children, "Google Play");
  assert.equal(at(links, 1).key, "https://play.example/android");
});

test("an empty links list renders the message text alone", () => {
  const row = renderBanner({ links: [] }).props.message as TestElement;
  const parts = row.props.children as unknown[];
  const links = parts[1] as TestElement[];
  assert.deepEqual(links, [], "no store links render when none are supplied");
});

test("the dismiss intent crosses to the banner and fires the host's callback", () => {
  let dismissals = 0;
  const onDismiss = (): void => {
    dismissals += 1;
  };
  const tree = renderBanner({ onDismiss });
  assert.equal(tree.props.onDismiss, onDismiss);
  (tree.props.onDismiss)();
  assert.equal(dismissals, 1);
});

test("the dismiss aria label defaults to the voice object's label and a supplied one overrides it", () => {
  assert.equal(renderBanner().props.dismissAriaLabel, "Dismiss");
  assert.equal(
    renderBanner({ dismissAriaLabel: "Hide the install banner" }).props.dismissAriaLabel,
    "Hide the install banner",
  );
});

test("pinning stays off the banner by default and crosses verbatim when supplied", () => {
  assert.equal("pinning" in renderBanner().props, false, "the default viewport pinning applies");
  assert.equal(renderBanner({ pinning: "flow" }).props.pinning, "flow");
  assert.equal(renderBanner({ pinning: "container" }).props.pinning, "container");
});

test("the banner carries no accept/decline-style actions of its own", () => {
  const tree = renderBanner();
  assert.equal("primaryAction" in tree.props, false);
  assert.equal("secondaryAction" in tree.props, false);
});
