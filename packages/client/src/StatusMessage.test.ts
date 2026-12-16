/**
 * Contract test for StatusMessage (memorize #185), following the
 * client contract tests' pattern: the component is called
 * directly and the Col element it returns is inspected — the
 * root renders unconditionally as a polite live region that
 * cannot be flattened away (`collapsable={false}`), on web via
 * `role="status"`, and a message renders as small centered
 * muted text followed by the large spacer while no message
 * (null, undefined, or empty) leaves the region mounted but
 * empty ARE the rendered contract, observable without reading
 * source.
 *
 * The component is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the repo
 * root) — the stub's `tokens` carries the small font-size step
 * at the DS scale's value. "react-native" is likewise mapped to
 * reactNativeStub, whose Platform reports "web", so the web
 * side of the live-region split is the one in play.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { StatusMessage, type StatusMessageProps } from "./StatusMessage";
import { Col, Spacer, Text } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

function renderMessage(props: StatusMessageProps): TestElement {
  return StatusMessage(props) as unknown as TestElement;
}

test("the root is a Col that stays in the tree and is a polite live region on web", () => {
  const tree = renderMessage({ message: "Saved" });
  assert.equal(tree.type, Col);
  assert.equal(tree.props.collapsable, false, "view flattening must not remove the live region");
  assert.equal(tree.props.role, "status", "web announces through role=status (#318)");
  assert.equal(
    "accessibilityLiveRegion" in tree.props,
    false,
    "the native live-region prop stays off the web root",
  );
});

test("a message renders as small centered muted text followed by the large spacer", () => {
  const tree = renderMessage({ message: "Added to your list" });
  const parts = tree.props.children as TestElement;
  assert.equal(parts.type, Symbol.for("react.fragment"), "the message renders as a fragment");
  const children = parts.props.children as TestElement[];
  assert.equal(children.length, 2);
  const text = children[0] as TestElement;
  assert.equal(text.type, Text);
  assert.equal(text.props.children, "Added to your list");
  assert.equal(text.props.textAlign, "center");
  assert.equal(text.props.fontSize, 14, "the small font-size step from the token scale");
  assert.equal(text.props.color, "$textMuted", "the theme-aware muted ink token, never a raw ramp");
  const spacer = children[1] as TestElement;
  assert.equal(spacer.type, Spacer);
  assert.equal(spacer.props.y, "l");
});

test("no message leaves the region mounted but empty", () => {
  for (const props of [{}, { message: null }, { message: undefined }, { message: "" }]) {
    const tree = renderMessage(props);
    assert.equal(tree.type, Col, "the root renders unconditionally");
    assert.equal(tree.props.role, "status", "the live region exists before any message");
    assert.equal(tree.props.children, null, "the region is empty without a message");
  }
});
