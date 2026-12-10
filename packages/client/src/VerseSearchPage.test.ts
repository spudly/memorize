/**
 * Contract test for VerseSearchPage (memorize #186;
 * copied from spudly/design-system#49's contract test and
 * adapted to this host's test setup).
 *
 * The page is called directly and the element tree it
 * returns is inspected — the "Search verses" heading, the
 * demo-mode notice verbatim above the search row, the
 * controlled SearchField whose placeholder example is
 * mode-aware (#276) with submit and the Search button both
 * firing onSearch under the app's disabled rule, the error
 * alert, the busy spinner above a results list that stays
 * mounted, the no-results empty state scoped to a completed
 * fruitless search (#287), and result rows whose add action
 * reports the verse id (or the disabled "Added"
 * confirmation, #242) ARE the rendered contract, observable
 * without reading source.
 *
 * Host adaptations: the DS original loads the built page
 * from the DS dist with its internal test harness. Here the
 * page is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the
 * repo root) — the published @spudly/ui entry pulls in
 * react-native / react-native-svg, which a plain Node test
 * process cannot parse. "react-native" is likewise mapped
 * to reactNativeStub (BoundedList imports FlatList from
 * it). The DS test's built-barrel pin is dropped: the page
 * is exported from @emindray/client's VerseSearchPage
 * subpath, not from the package barrel — the barrel stays
 * free of @spudly/ui so plain-Node consumers of the engine
 * never load it. The shell assertions follow the host
 * copy's shell adaptation (memorize #189/#191/#192/#193
 * pattern): no BigFooterShell wrapper — the page renders
 * directly in ScreenContainer — and no footer/header prop
 * crosses. The host EmptyState copy carries no `icon` or
 * `announce` prop (see EmptyState.tsx's header), so the
 * empty state's decorative icon and announce flag are
 * asserted absent rather than present. The stub needed
 * three additions for this page: `FieldRow`, `SearchField`,
 * and `Spinner`, and its `Alert` stub gains the `actions`
 * prop and its `Button` stub the `disabled` prop the page
 * carries (see spudlyUiStub.ts).
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import "./reactNativeStub";

import { BoundedList } from "./BoundedList";
import { EmptyState } from "./EmptyState";
import {
  Alert,
  Button,
  Card,
  FieldRow,
  ScreenContainer,
  SearchField,
  Spinner,
  Text,
} from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  props: Record<string, unknown>;
};

type PageProps = Record<string, unknown>;

type PageComponent = (props: PageProps) => TestElement;

async function loadPage(): Promise<PageComponent> {
  const page = (await import("./VerseSearchPage")) as unknown as {
    VerseSearchPage: PageComponent;
  };
  return page.VerseSearchPage;
}

function screenChildren(tree: TestElement): TestElement[] {
  // The page renders its content directly in ScreenContainer —
  // @spudly/ui 17.2.0 exports no footer shell for it to wrap in
  // (see the shell adaptation note in the page's header).
  assert.equal(tree.type, ScreenContainer);
  const children = tree.props.children as TestElement | TestElement[];
  return Array.isArray(children) ? children : [children];
}

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  assert.ok(item !== undefined, `expected an element at index ${String(index)}`);
  return item;
}

function last<T>(items: readonly T[]): T {
  return at(items, items.length - 1);
}

function childElements(element: TestElement): TestElement[] {
  const raw: unknown = element.props.children;
  const list: unknown[] = Array.isArray(raw) ? raw : [raw];
  return list.filter((child): child is TestElement => typeof child === "object" && child !== null);
}

function textOf(element: TestElement): string {
  const children = element.props.children;
  return (Array.isArray(children) ? children : [children])
    .map((c) => (typeof c === "string" ? c : ""))
    .join("")
    .replaceAll(/\s+/g, " ")
    .trim();
}

const RESULTS = [
  { id: "v1", reference: "Ether 12:27", text: "And if men come unto me" },
  {
    id: "v2",
    reference: "Moroni 10:4",
    text: "And when ye shall receive these things",
    added: true,
  },
];

function baseProps(overrides: PageProps = {}): PageProps {
  return {
    query: "weakness",
    onQueryChange: (_v: string) => {
      /* noop */
    },
    onSearch: () => {
      /* noop */
    },
    isSearching: false,
    usingDemo: false,
    errorMessage: null,
    results: RESULTS,
    onAddVerse: (_id: string) => {
      /* noop */
    },
    ...overrides,
  };
}

function renderRow(tree: TestElement, item: unknown): TestElement {
  const list = last(screenChildren(tree));
  const renderItem = list.props.renderItem as (info: { item: unknown }) => TestElement;
  const rowElement = renderItem({ item });
  return (rowElement.type as (props: PageProps) => TestElement)(rowElement.props);
}

test("the heading is the app screen's own; the shell is the plain ScreenContainer", async () => {
  const VerseSearchPage = await loadPage();
  const tree = VerseSearchPage(baseProps());
  assert.equal(tree.type, ScreenContainer);
  assert.equal(tree.props.footer, undefined, "no footer crosses — the host copy drops the shell props");
  const heading = at(screenChildren(tree), 0);
  assert.equal(heading.type, Text);
  assert.equal(heading.props.variant, "heading");
  assert.equal(heading.props.children, "Search verses");
});

test("the demo-mode notice carries the app's text verbatim, above the search row", async () => {
  const VerseSearchPage = await loadPage();
  const children = screenChildren(VerseSearchPage(baseProps({ usingDemo: true })));
  const notice = at(children, 1);
  assert.equal(notice.type, Alert);
  assert.equal(notice.props.severity, "info");
  assert.equal(
    textOf(notice),
    "Searching the built-in demo set. Add a gospel-engine API key in Settings for full-library search.",
    "the demo notice text is the app's, verbatim",
  );
  assert.equal(at(children, 2).type, FieldRow, "the notice renders above the search row");
  const noDemo = screenChildren(VerseSearchPage(baseProps({ usingDemo: false })));
  assert.equal(at(noDemo, 1), null, "no demo notice renders outside demo mode");
});

test("the search row wires the field and the button to the one search callback", async () => {
  const VerseSearchPage = await loadPage();
  let searches = 0;
  const onSearch = () => {
    searches += 1;
  };
  const onQueryChange = (_v: string) => {
    /* noop */
  };
  const tree = VerseSearchPage(baseProps({ onSearch, onQueryChange }));
  const [field, button] = childElements(at(screenChildren(tree), 2)) as [TestElement, TestElement];
  assert.equal(field.type, SearchField, "the search row renders the DS SearchField");
  assert.equal(field.props.value, "weakness", "the field is controlled by the query props");
  assert.equal(field.props.onChangeText, onQueryChange);
  assert.equal(field.props.onSubmitEditing, onSearch, "submitting the field fires onSearch");
  assert.equal(field.props.grow, true, "the field takes the row's remaining width");
  assert.equal(
    field.props.placeholder,
    "e.g. Ether 12:27 or “charity”",
    "full-library mode keeps the charity placeholder (#276)",
  );
  assert.equal(button.type, Button);
  assert.equal(button.props.children, "Search");
  assert.equal(button.props.disabled, false, "a non-blank idle query enables Search");
  (button.props.onPress as () => void)();
  assert.equal(searches, 1, "the Search button fires the same onSearch");

  const demoTree = VerseSearchPage(baseProps({ usingDemo: true }));
  const demoField = at(childElements(at(screenChildren(demoTree), 2)), 0);
  assert.equal(
    demoField.props.placeholder,
    "e.g. Ether 12:27 or “weakness”",
    "demo mode selects the weakness placeholder (#276)",
  );

  const blankBtn = at(childElements(at(screenChildren(VerseSearchPage(baseProps({ query: "   " }))), 2)), 1);
  assert.equal(blankBtn.props.disabled, true, "a blank query disables Search, as the app's does");
  const busyBtn = at(
    childElements(at(screenChildren(VerseSearchPage(baseProps({ isSearching: true }))), 2)),
    1,
  );
  assert.equal(busyBtn.props.disabled, true, "searching disables Search, as the app's does");
});

test("the error alert carries the app-composed message", async () => {
  const VerseSearchPage = await loadPage();
  const children = screenChildren(VerseSearchPage(baseProps({ errorMessage: "Search failed" })));
  const alert = at(children, 3);
  assert.equal(alert.type, Alert);
  assert.equal(alert.props.severity, "error");
  assert.equal(alert.props.children, "Search failed", "the error message renders verbatim");
  // #856: the error alert carries a Retry action wired to onSearch.
  const actions = alert.props.actions as { label: string; onPress: () => void }[];
  assert.equal(actions.length, 1, "the error alert carries one recovery action");
  assert.equal(at(actions, 0).label, "Retry");
  let retries = 0;
  const retryAlert = at(
    screenChildren(
      VerseSearchPage(
        baseProps({
          errorMessage: "Search failed",
          onSearch: () => {
            retries += 1;
          },
        }),
      ),
    ),
    3,
  );
  const retryActions = retryAlert.props.actions as { label: string; onPress: () => void }[];
  at(retryActions, 0).onPress();
  assert.equal(retries, 1, "Retry fires the page's onSearch");
  const noError = screenChildren(VerseSearchPage(baseProps()));
  assert.equal(at(noError, 3), null, "no error renders no alert");
});

test("the busy spinner renders above a results list that stays mounted", async () => {
  const VerseSearchPage = await loadPage();
  const children = screenChildren(VerseSearchPage(baseProps({ isSearching: true })));
  const spinner = at(children, 4);
  assert.equal(spinner.type, Spinner, "the spinner renders while a search is in flight");
  assert.equal(spinner.props.label, "Loading");
  const list = at(children, 5);
  assert.equal(list.type, BoundedList, "the list stays mounted while searching");
  assert.equal(list.props.data, RESULTS, "the previous results stay in the list — no blanking");
  const idle = screenChildren(VerseSearchPage(baseProps()));
  assert.equal(at(idle, 4), null, "no spinner renders when idle");
  assert.equal(at(idle, 5).type, BoundedList);
  const keyExtractor = at(idle, 5).props.keyExtractor as (item: unknown) => string;
  assert.equal(keyExtractor(at(RESULTS, 0)), "v1", "rows key off the verse id");
});

test("a completed search with no results renders the empty state; the pre-search state does not (#287)", async () => {
  const VerseSearchPage = await loadPage();
  const fruitless = last(screenChildren(VerseSearchPage(baseProps({ results: [], hasSearched: true }))));
  assert.equal(fruitless.type, EmptyState);
  assert.equal(fruitless.props.title, "No results");
  assert.equal(fruitless.props.body, "Try a different word or reference.");
  assert.equal(
    fruitless.props.announce,
    undefined,
    "the host EmptyState copy carries no announce prop (see EmptyState.tsx's header)",
  );
  assert.equal(
    fruitless.props.icon,
    undefined,
    "the host EmptyState copy carries no icon prop (see EmptyState.tsx's header)",
  );
  assert.equal(fruitless.props.actionLabel, "Clear search");
  const cleared: string[] = [];
  const withClear = last(
    screenChildren(
      VerseSearchPage(
        baseProps({
          results: [],
          hasSearched: true,
          onQueryChange: (v: string) => {
            cleared.push(v);
          },
        }),
      ),
    ),
  );
  (withClear.props.onAction as () => void)();
  assert.deepEqual(cleared, [""], "Clear search clears the query via onQueryChange");

  const preSearch = last(screenChildren(VerseSearchPage(baseProps({ results: [] }))));
  assert.equal(preSearch.type, BoundedList, "before the first search there is deliberately no message");
  const searching = last(
    screenChildren(VerseSearchPage(baseProps({ results: [], hasSearched: true, isSearching: true }))),
  );
  assert.equal(searching.type, BoundedList, "while searching the spinner, not the empty state, is the feedback");
  const errored = last(
    screenChildren(VerseSearchPage(baseProps({ results: [], hasSearched: true, errorMessage: "boom" }))),
  );
  assert.equal(errored.type, BoundedList, "when the search failed the error alert, not the empty state, is the feedback");
});

test("result rows mirror the app card and the add action reports the verse id", async () => {
  const VerseSearchPage = await loadPage();
  const added: string[] = [];
  const tree = VerseSearchPage(
    baseProps({
      onAddVerse: (id: string) => {
        added.push(id);
      },
    }),
  );
  const row = renderRow(tree, at(RESULTS, 0));
  assert.equal(row.type, Card, "a result row is a card");
  const [reference, text, button] = childElements(row) as [TestElement, TestElement, TestElement];
  assert.equal(reference.type, Text);
  assert.equal(reference.props.variant, "subheading");
  assert.equal(reference.props.children, "Ether 12:27");
  assert.equal(text.props.variant, "verse");
  assert.equal(text.props.children, at(RESULTS, 0).text);
  assert.equal(button.type, Button);
  assert.equal(button.props.children, "Add to memorize list", "the row button is the app's");
  assert.equal(button.props.size, "sm");
  (button.props.onPress as () => void)();
  assert.deepEqual(added, ["v1"], "the add action fires onAddVerse with the verse id");
});

test("an added result renders the disabled Added confirmation, not the Add button (#242)", async () => {
  const VerseSearchPage = await loadPage();
  const tree = VerseSearchPage(baseProps());
  const row = renderRow(tree, at(RESULTS, 1));
  const button = at(childElements(row), 2);
  assert.equal(button.props.children, "Added");
  assert.equal(button.props.size, "sm");
  assert.equal(button.props.variant, "secondary");
  assert.equal(button.props.disabled, true, "the Added confirmation is disabled");
});
