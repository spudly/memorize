import type { AppShellPageTabBarTab } from "@emindray/client/AppShellPage";
import type { MemorizeStore, ScriptureDataSource, SyncController } from "@emindray/client";

import { i18n } from "./locales/i18n";
import ReviewScreen from "./screens/ReviewScreen";
import SearchScreen from "./screens/SearchScreen";
import SettingsScreen from "./screens/SettingsScreen";
import VersesScreen from "./screens/VersesScreen";

/**
 * The native shell's tabs for the AppShellPage frame (#205,
 * extracted from App for max-lines, like TabButton was before
 * it): each tab's label, its section `type`, and its screen,
 * composed as data for the DS shell's bottom tab bar. The
 * `type` is the icon contract — the DS renders its own icon
 * for the section (verses → `verses`, search → `find`,
 * review → `review`, settings → `settings`); the host never
 * supplies an icon or a tint. Each tab is built by its own
 * small builder so no function outgrows the line budget.
 */
function versesTab(store: MemorizeStore): AppShellPageTabBarTab {
  return {
    id: "verses",
    type: "verses",
    label: i18n._({ id: "tab.verses", message: "Verses" }),
    content: <VersesScreen store={store} />,
  };
}

function searchTab(store: MemorizeStore, dataSource: ScriptureDataSource): AppShellPageTabBarTab {
  return {
    id: "search",
    type: "find",
    label: i18n._({ id: "tab.search", message: "Search" }),
    content: <SearchScreen store={store} dataSource={dataSource} usingDemo />,
  };
}

function reviewTab(store: MemorizeStore): AppShellPageTabBarTab {
  return {
    id: "review",
    type: "review",
    label: i18n._({ id: "tab.review", message: "Review" }),
    content: <ReviewScreen store={store} />,
  };
}

function settingsTab(
  store: MemorizeStore,
  syncController: SyncController | null,
): AppShellPageTabBarTab {
  return {
    id: "settings",
    type: "settings",
    label: i18n._({ id: "tab.settings", message: "Settings" }),
    content: <SettingsScreen store={store} syncController={syncController} />,
  };
}

export function shellTabs(
  store: MemorizeStore,
  dataSource: ScriptureDataSource,
  syncController: SyncController | null = null,
): AppShellPageTabBarTab[] {
  return [
    versesTab(store),
    searchTab(store, dataSource),
    reviewTab(store),
    settingsTab(store, syncController),
  ];
}
