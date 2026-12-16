/**
 * Contract test for BoundedList (memorize #182), following the
 * client contract tests' pattern: the component is called
 * directly and the FlatList element it returns is inspected —
 * the bounding flex style, the data / keyExtractor / renderItem
 * passthrough, the token-sized separator the list renders
 * itself (8px by default, 12px at `md`, none at `none`), the
 * page content inset only at `contentInset="page"`, and the
 * optional slots and handlers crossing only when supplied ARE
 * the rendered contract, observable without reading source.
 *
 * The component is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the repo
 * root) — the stub's `tokens` carries the spacing steps the
 * separators and inset read, at the DS scale's values.
 * "react-native" is likewise mapped to reactNativeStub (the
 * FlatList and the separators' View come from it).
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { FlatList, View } from "./reactNativeStub";

import { BoundedList, type BoundedListProps } from "./BoundedList";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

const DATA = ["alpha", "beta", "gamma"];

function baseProps(overrides: Partial<BoundedListProps<string>> = {}): BoundedListProps<string> {
  return {
    data: DATA,
    keyExtractor: (item) => item,
    renderItem: () => null,
    ...overrides,
  };
}

function renderList(overrides: Partial<BoundedListProps<string>> = {}): TestElement {
  return BoundedList(baseProps(overrides)) as unknown as TestElement;
}

function separatorElement(tree: TestElement): TestElement {
  const separator = tree.props.ItemSeparatorComponent as () => TestElement;
  assert.equal(typeof separator, "function", "a separator component crosses by default");
  return separator();
}

test("the list is bounded with flex 1 and the rows' contract crosses verbatim", () => {
  const props = baseProps();
  const tree = BoundedList(props) as unknown as TestElement;
  assert.equal(tree.type, FlatList, "the component renders react-native's FlatList");
  assert.deepEqual(tree.props.style, { flex: 1 }, "the bounding style lands on the FlatList (#188)");
  assert.equal(tree.props.data, DATA);
  assert.equal(tree.props.keyExtractor, props.keyExtractor);
  assert.equal(tree.props.renderItem, props.renderItem);
});

test("the default separator is the spacing scale's 8px step, rendered as a View", () => {
  const separator = separatorElement(renderList());
  assert.equal(separator.type, View);
  assert.deepEqual(separator.props.style, { height: 8 });
});

test('separator="md" gives the 12px card rhythm and separator="none" renders no separator', () => {
  const md = separatorElement(renderList({ separator: "md" }));
  assert.equal(md.type, View);
  assert.deepEqual(md.props.style, { height: 12 });
  assert.equal(renderList({ separator: "none" }).props.ItemSeparatorComponent, undefined);
});

test('the content container is unpadded by default and carries the page inset at contentInset="page"', () => {
  assert.equal("contentContainerStyle" in renderList().props, false);
  assert.deepEqual(renderList({ contentInset: "page" }).props.contentContainerStyle, {
    paddingHorizontal: 16,
    paddingBottom: 32,
  });
});

test("no optional slot or handler crosses when none is supplied", () => {
  const tree = renderList();
  for (const key of [
    "ListHeaderComponent",
    "ListEmptyComponent",
    "ListFooterComponent",
    "onEndReached",
    "onEndReachedThreshold",
    "onScroll",
    "onLayout",
    "onContentSizeChange",
    "keyboardShouldPersistTaps",
  ]) {
    assert.equal(key in tree.props, false, `${key} stays off the FlatList when unsupplied`);
  }
});

test("every supplied optional slot and handler crosses to the FlatList verbatim", () => {
  const header = (): null => null;
  const empty = (): null => null;
  const footer = (): null => null;
  const onEndReached = (): void => undefined;
  const onScroll = (): void => undefined;
  const onLayout = (): void => undefined;
  const onContentSizeChange = (): void => undefined;
  const tree = renderList({
    ListHeaderComponent: header,
    ListEmptyComponent: empty,
    ListFooterComponent: footer,
    onEndReached,
    onEndReachedThreshold: 0.5,
    onScroll,
    onLayout,
    onContentSizeChange,
    keyboardShouldPersistTaps: "handled",
  });
  assert.equal(tree.props.ListHeaderComponent, header);
  assert.equal(tree.props.ListEmptyComponent, empty);
  assert.equal(tree.props.ListFooterComponent, footer);
  assert.equal(tree.props.onEndReached, onEndReached);
  assert.equal(tree.props.onEndReachedThreshold, 0.5);
  assert.equal(tree.props.onScroll, onScroll);
  assert.equal(tree.props.onLayout, onLayout);
  assert.equal(tree.props.onContentSizeChange, onContentSizeChange);
  assert.equal(tree.props.keyboardShouldPersistTaps, "handled");
});
