/**
 * Native shellTabs tests, in the app package's Jest style: the
 * builder composes the shell's four tabs in order — verses,
 * search, review, settings — each with its id, its DS icon
 * `type`, and its localized label, and each tab's content is
 * its screen element carrying exactly the inputs that screen
 * takes (the store everywhere, the data source and the demo
 * flag on search, the sync controller on settings, which
 * defaults to null when none is given). The four screens are
 * mocked; Lingui runs for real.
 */
import type { MemorizeStore, ScriptureDataSource, SyncController } from "@emindray/client";
import type { ReactElement } from "react";

import ReviewScreen from "./screens/ReviewScreen";
import SearchScreen from "./screens/SearchScreen";
import SettingsScreen from "./screens/SettingsScreen";
import VersesScreen from "./screens/VersesScreen";
import { shellTabs } from "./shellTabs";

jest.mock("./screens/ReviewScreen", () => {
  function MockReviewScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockReviewScreen };
});

jest.mock("./screens/SearchScreen", () => {
  function MockSearchScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockSearchScreen };
});

jest.mock("./screens/SettingsScreen", () => {
  function MockSettingsScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockSettingsScreen };
});

jest.mock("./screens/VersesScreen", () => {
  function MockVersesScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockVersesScreen };
});

type TabContentProps = {
  store?: unknown;
  dataSource?: unknown;
  usingDemo?: boolean;
  syncController?: unknown;
};

type Tab = {
  id: string;
  type: string;
  label: string;
  content: ReactElement<TabContentProps>;
};

const store = {} as unknown as MemorizeStore;
const dataSource = {} as unknown as ScriptureDataSource;
const syncController = {} as unknown as SyncController;

function tabs(...args: Parameters<typeof shellTabs>): Tab[] {
  return shellTabs(...args) as unknown as Tab[];
}

function at(items: Tab[], index: number): Tab {
  const tab = items[index];
  if (!tab) {
    throw new Error(`expected a tab at index ${String(index)}`);
  }
  return tab;
}

describe("shellTabs", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("composes the four tabs in order with their ids, icon types, and labels", () => {
    const result = tabs(store, dataSource, syncController);
    expect(result.map((tab) => tab.id)).toEqual(["verses", "search", "review", "settings"]);
    expect(result.map((tab) => tab.type)).toEqual(["verses", "find", "review", "settings"]);
    expect(result.map((tab) => tab.label)).toEqual(["Verses", "Search", "Review", "Settings"]);
  });

  it("the verses tab's content is the verses screen carrying the store", () => {
    const content = at(tabs(store, dataSource, syncController), 0).content;
    expect(content.type).toBe(VersesScreen);
    expect(content.props.store).toBe(store);
  });

  it("the search tab's content is the search screen with the store, the data source, and the demo flag", () => {
    const content = at(tabs(store, dataSource, syncController), 1).content;
    expect(content.type).toBe(SearchScreen);
    expect(content.props.store).toBe(store);
    expect(content.props.dataSource).toBe(dataSource);
    expect(content.props.usingDemo).toBe(true);
  });

  it("the review tab's content is the review screen carrying the store", () => {
    const content = at(tabs(store, dataSource, syncController), 2).content;
    expect(content.type).toBe(ReviewScreen);
    expect(content.props.store).toBe(store);
  });

  it("the settings tab's content is the settings screen with the store and the sync controller", () => {
    const content = at(tabs(store, dataSource, syncController), 3).content;
    expect(content.type).toBe(SettingsScreen);
    expect(content.props.store).toBe(store);
    expect(content.props.syncController).toBe(syncController);
  });

  it("the settings tab's sync controller defaults to null when none is given", () => {
    const content = at(tabs(store, dataSource), 3).content;
    expect(content.type).toBe(SettingsScreen);
    expect(content.props.syncController).toBeNull();
  });
});
