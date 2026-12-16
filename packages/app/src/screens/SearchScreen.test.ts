/**
 * Native SearchScreen tests (#49), in the app package's Jest style:
 * running a search drives the client search flow and lands its
 * outcome in the results / searched / error state with busy cleared;
 * adding a result resolves it back to the full verse and saves
 * through the handled save, while an unknown id saves nothing. The
 * search page, client flow functions, and Lingui are mocked;
 * useState is stubbed with value overrides and recorded setters.
 */
import {
  findVerseById,
  runSearchFlow,
  saveVerseHandled,
  toSearchResultItems,
  type MemorizeStore,
  type ScriptureDataSource,
  type Verse,
} from "@emindray/client";
import { VerseSearchPage } from "@emindray/client/VerseSearchPage";
import type { ReactElement } from "react";
import * as React from "react";

import SearchScreen from "./SearchScreen";

jest.mock("@emindray/client/VerseSearchPage", () => {
  function MockVerseSearchPage(): null {
    return null;
  }
  return { __esModule: true, VerseSearchPage: MockVerseSearchPage };
});

jest.mock("@emindray/client", () => ({
  findVerseById: jest.fn(),
  runSearchFlow: jest.fn(),
  saveVerseHandled: jest.fn(),
  toSearchResultItems: jest.fn(),
}));

jest.mock("@lingui/react", () => ({
  useLingui: () => ({
    i18n: {
      _: (descriptor: { message: string }) => descriptor.message,
    },
  }),
}));

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  const values: unknown[] = [];
  const setters: jest.Mock[] = [];
  return {
    ...actual,
    useState: (initial: unknown) => {
      const index = setters.length;
      const setter = jest.fn();
      setters.push(setter);
      const value = values[index] === undefined ? initial : values[index];
      return [value, setter];
    },
    __values: values,
    __setters: setters,
  };
});

type HookReact = {
  __values: unknown[];
  __setters: jest.Mock[];
};

const hookReact = React as unknown as HookReact;
const mockFindVerseById = findVerseById as jest.Mock;
const mockRunSearchFlow = runSearchFlow as jest.Mock;
const mockSaveVerseHandled = saveVerseHandled as jest.Mock;
const mockToSearchResultItems = toSearchResultItems as jest.Mock;

type PageProps = {
  query?: string;
  isSearching?: boolean;
  usingDemo?: boolean;
  errorMessage?: string | null;
  results?: unknown;
  hasSearched?: boolean;
  onSearch?: () => void;
  onAddVerse?: (verseId: string) => void;
};

const renderScreen = SearchScreen as unknown as (props: {
  store: MemorizeStore;
  dataSource: ScriptureDataSource;
  usingDemo: boolean;
}) => ReactElement<PageProps>;

// useState order in the screen: query, results, error, busy,
// searched.
const QUERY_VALUE = 0;
const RESULTS_VALUE = 1;
const RESULTS_SETTER = 1;
const ERROR_SETTER = 2;
const BUSY_SETTER = 3;
const SEARCHED_SETTER = 4;

const VERSE: Verse = {
  id: "john-3-16",
  reference: "John 3:16",
  text: "For God so loved the world",
};

const dataSource = {} as unknown as ScriptureDataSource;

function storeDouble() {
  const store = {
    getState: () => ({
      data: {
        verses: [
          {
            verse: VERSE,
            status: "learning",
            addedAt: "2026-11-01T00:00:00.000Z",
            drillRound: 0,
            drillPeeks: 0,
            reviewsCompleted: 0,
          },
        ],
        settings: {},
        updatedAt: "2026-11-01T00:00:00.000Z",
      },
    }),
  } as unknown as MemorizeStore;
  return store;
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("SearchScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hookReact.__values.length = 0;
    hookReact.__setters.length = 0;
    mockToSearchResultItems.mockReturnValue([{ id: "john-3-16", added: true }]);
  });

  it("renders the search page with initial state and items mapped against the library", () => {
    const store = storeDouble();
    const tree = renderScreen({ store, dataSource, usingDemo: true });
    expect(tree.type).toBe(VerseSearchPage);
    expect(tree.props.query).toBe("");
    expect(tree.props.isSearching).toBe(false);
    expect(tree.props.usingDemo).toBe(true);
    expect(tree.props.errorMessage).toBeNull();
    expect(tree.props.hasSearched).toBe(false);
    expect(mockToSearchResultItems).toHaveBeenCalledWith([], [VERSE]);
    expect(tree.props.results).toEqual([{ id: "john-3-16", added: true }]);
  });

  it("running a search drives the flow and lands its outcome in state", async () => {
    const store = storeDouble();
    hookReact.__values[QUERY_VALUE] = "love";
    mockRunSearchFlow.mockResolvedValue({ results: [VERSE], searched: true, error: null });
    const tree = renderScreen({ store, dataSource, usingDemo: false });
    tree.props.onSearch?.();
    await flush();
    expect(mockRunSearchFlow).toHaveBeenCalledTimes(1);
    const flowArgs = (mockRunSearchFlow.mock.calls as unknown[][])[0]?.[0] as {
      dataSource: unknown;
      store: unknown;
      query: unknown;
      searchFailedFallback: unknown;
      saveVerse: unknown;
    };
    expect(flowArgs.dataSource).toBe(dataSource);
    expect(flowArgs.store).toBe(store);
    expect(flowArgs.query).toBe("love");
    expect(flowArgs.searchFailedFallback).toBe("Search failed");
    expect(flowArgs.saveVerse).toEqual(expect.any(Function));
    expect(hookReact.__setters[RESULTS_SETTER]).toHaveBeenCalledWith([VERSE]);
    expect(hookReact.__setters[SEARCHED_SETTER]).toHaveBeenCalledWith(true);
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenCalledWith(null);
    expect(hookReact.__setters[BUSY_SETTER]).toHaveBeenCalledWith(true);
    expect(hookReact.__setters[BUSY_SETTER]).toHaveBeenLastCalledWith(false);
  });

  it("a flow error lands in the error state with busy still cleared", async () => {
    const store = storeDouble();
    mockRunSearchFlow.mockResolvedValue({ results: [], searched: true, error: "Search failed" });
    const tree = renderScreen({ store, dataSource, usingDemo: false });
    tree.props.onSearch?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith("Search failed");
    expect(hookReact.__setters[BUSY_SETTER]).toHaveBeenLastCalledWith(false);
  });

  it("adding a result resolves the full verse and saves it through the handled save", () => {
    const store = storeDouble();
    hookReact.__values[RESULTS_VALUE] = [VERSE];
    mockFindVerseById.mockReturnValue(VERSE);
    const tree = renderScreen({ store, dataSource, usingDemo: false });
    tree.props.onAddVerse?.("john-3-16");
    expect(mockFindVerseById).toHaveBeenCalledWith([VERSE], "john-3-16");
    expect(mockSaveVerseHandled).toHaveBeenCalledTimes(1);
    const saveArgs: unknown[] = (mockSaveVerseHandled.mock.calls as [unknown[]])[0];
    expect(saveArgs[0]).toBe(store);
    expect(saveArgs[1]).toBe(VERSE);
    expect(saveArgs[2]).toBe("Couldn't save that verse");
    expect(saveArgs[3]).toBe(hookReact.__setters[ERROR_SETTER]);
  });

  it("adding an unknown id saves nothing", () => {
    const store = storeDouble();
    mockFindVerseById.mockReturnValue(undefined);
    const tree = renderScreen({ store, dataSource, usingDemo: false });
    tree.props.onAddVerse?.("missing");
    expect(mockSaveVerseHandled).not.toHaveBeenCalled();
  });
});
