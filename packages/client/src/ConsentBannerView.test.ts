/**
 * Contract test for ConsentBannerView (memorize #185), following
 * the client contract tests' pattern: the view is called directly
 * and the FixedActionBanner element it returns is inspected —
 * the message composed from the text before the inline
 * privacy-policy link, the link itself (a real link carrying its
 * href and label), and the text after it, plus the Decline /
 * Accept actions wired to the host's callbacks with the voice
 * defaults standing in until the host overrides a label ARE the
 * rendered contract, observable without reading source.
 *
 * The view is imported from source, with "@spudly/ui" redirected
 * to the local spudlyUiStub by the client Jest project's
 * moduleNameMapper (see jest.config.cjs at the repo root) — the
 * stub's `useVoice` carries the DS voice defaults for the two
 * action labels ("Accept" / "Decline").
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";
import { Fragment } from "react";

import { ConsentBannerView, type ConsentBannerViewProps } from "./ConsentBannerView";
import { FixedActionBanner, TextLink } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

function baseProps(overrides: Partial<ConsentBannerViewProps> = {}): ConsentBannerViewProps {
  return {
    messageBeforeLink: "We use cookies as described in our",
    linkLabel: "Privacy Policy",
    linkHref: "/privacy",
    messageAfterLink: ".",
    onAccept: () => undefined,
    onDecline: () => undefined,
    ...overrides,
  };
}

function renderBanner(overrides: Partial<ConsentBannerViewProps> = {}): TestElement {
  return ConsentBannerView(baseProps(overrides)) as unknown as TestElement;
}

test("the view renders the DS FixedActionBanner", () => {
  assert.equal(renderBanner().type, FixedActionBanner);
});

test("the message is the before-text, the policy link, and the after-text, in order", () => {
  const message = renderBanner().props.message as TestElement;
  assert.equal(message.type, Fragment, "the message is a fragment of text and link");
  const parts = message.props.children as unknown[];
  assert.equal(parts.length, 4);
  assert.equal(parts[0], "We use cookies as described in our");
  assert.equal(parts[1], " ", "a single space separates the before-text from the link");
  const link = parts[2] as TestElement;
  assert.equal(link.type, TextLink, "the policy reference renders as a TextLink");
  assert.equal(link.props.href, "/privacy", "the link navigates to the supplied href (#248)");
  assert.equal(link.props.children, "Privacy Policy");
  assert.equal(parts[3], ".");
});

test("the after-link text defaults to empty when the link ends the sentence", () => {
  const props = baseProps();
  delete props.messageAfterLink;
  const message = (ConsentBannerView(props) as unknown as TestElement).props
    .message as TestElement;
  const parts = message.props.children as unknown[];
  assert.equal(parts[3], "", "no trailing text follows the link by default");
});

test("Decline is the secondary action and Accept the primary, each wired to its callback", () => {
  let accepts = 0;
  let declines = 0;
  const tree = renderBanner({
    onAccept: () => {
      accepts += 1;
    },
    onDecline: () => {
      declines += 1;
    },
  });
  const secondary = tree.props.secondaryAction as { label: string; onPress: () => void };
  const primary = tree.props.primaryAction as { label: string; onPress: () => void };
  secondary.onPress();
  assert.equal(declines, 1, "the secondary action reports the decline intent");
  assert.equal(accepts, 0);
  primary.onPress();
  assert.equal(accepts, 1, "the primary action reports the accept intent");
});

test("the action labels default to the voice object's labels", () => {
  const tree = renderBanner();
  assert.equal((tree.props.primaryAction as { label: string }).label, "Accept");
  assert.equal((tree.props.secondaryAction as { label: string }).label, "Decline");
});

test("supplied action labels override the voice defaults", () => {
  const tree = renderBanner({ acceptLabel: "Allow cookies", declineLabel: "No thanks" });
  assert.equal((tree.props.primaryAction as { label: string }).label, "Allow cookies");
  assert.equal((tree.props.secondaryAction as { label: string }).label, "No thanks");
});

test("the banner carries no dismiss or pinning props of its own", () => {
  const tree = renderBanner();
  assert.equal("onDismiss" in tree.props, false);
  assert.equal("pinning" in tree.props, false);
  assert.equal("position" in tree.props, false);
});
