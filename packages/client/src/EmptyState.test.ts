/**
 * Contract test for EmptyState (memorize #182), following the
 * client contract tests' pattern: the component is called
 * directly and the Col element it returns is inspected — the
 * centered column shell, the title as a subheading, the optional
 * centered hint body, and the optional action as a secondary
 * Button in exactly one of its two forms (link form via
 * `actionHref`, callback form via `onAction`, the link form
 * winning when both cross) ARE the rendered contract,
 * observable without reading source.
 *
 * The component is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the repo
 * root) — the stub's `Col`, `Text`, and `Button` are the
 * composition's components.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { EmptyState, type EmptyStateProps } from "./EmptyState";
import { Button, Col, Text } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

function renderState(props: EmptyStateProps): TestElement {
  return EmptyState(props) as unknown as TestElement;
}

function slots(tree: TestElement): unknown[] {
  return tree.props.children as unknown[];
}

test("the shell is a centered column with the small gap and extra-large padding", () => {
  const tree = renderState({ title: "Nothing here yet" });
  assert.equal(tree.type, Col);
  assert.equal(tree.props.center, true);
  assert.equal(tree.props.middle, true);
  assert.equal(tree.props.gap, "s");
  assert.equal(tree.props.p, "xl");
});

test("the title renders as a subheading in the first slot", () => {
  const title = slots(renderState({ title: "No verses yet" }))[0] as TestElement;
  assert.equal(title.type, Text);
  assert.equal(title.props.variant, "subheading");
  assert.equal(title.props.children, "No verses yet");
});

test("the body slot is empty without a body and a centered hint with one", () => {
  assert.equal(slots(renderState({ title: "T" }))[1], null, "no body renders no hint");
  const body = slots(renderState({ title: "T", body: "Add your first verse to begin." })) [1] as TestElement;
  assert.equal(body.type, Text);
  assert.equal(body.props.variant, "hint");
  assert.equal(body.props.textAlign, "center");
  assert.equal(body.props.children, "Add your first verse to begin.");
});

test("the action slot is empty when no action label is supplied, even with a handler", () => {
  const tree = renderState({ title: "T", onAction: () => undefined });
  assert.equal(slots(tree)[2], null, "a handler without a label renders no button");
});

test("the action slot is empty when a label crosses with neither handler nor href", () => {
  const tree = renderState({ title: "T", actionLabel: "Add a verse" });
  assert.equal(slots(tree)[2], null, "a label alone renders no button");
});

test("the callback form renders a secondary Button wired to onAction", () => {
  let presses = 0;
  const tree = renderState({
    title: "T",
    actionLabel: "Try again",
    onAction: () => {
      presses += 1;
    },
  });
  const action = slots(tree)[2] as TestElement;
  assert.equal(action.type, Button);
  assert.equal(action.props.variant, "secondary");
  assert.equal(action.props.children, "Try again");
  assert.equal("href" in action.props, false, "the callback form carries no href");
  (action.props.onPress as () => void)();
  assert.equal(presses, 1, "pressing the action invokes the host's callback");
});

test("the link form renders a secondary Button carrying the href and no press handler", () => {
  const tree = renderState({ title: "T", actionLabel: "Browse verses", actionHref: "/verses" });
  const action = slots(tree)[2] as TestElement;
  assert.equal(action.type, Button);
  assert.equal(action.props.variant, "secondary");
  assert.equal(action.props.children, "Browse verses");
  assert.equal(action.props.href, "/verses", "the link form navigates by href (#248)");
  assert.equal("onPress" in action.props, false, "the link form carries no press handler");
});

test("the link form wins when both an href and a callback cross", () => {
  const tree = renderState({
    title: "T",
    actionLabel: "Go",
    actionHref: "/go",
    onAction: () => undefined,
  });
  const action = slots(tree)[2] as TestElement;
  assert.equal(action.props.href, "/go");
  assert.equal("onPress" in action.props, false);
});
