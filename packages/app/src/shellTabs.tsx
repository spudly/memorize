import type { TabbedShellPageTab } from "@emindray/client/TabbedShellPage";
import type { MemorizeStore, ScriptureDataSource, SyncController } from "@emindray/client";

import { i18n } from "./locales/i18n";
import ReviewScreen from "./screens/ReviewScreen";
import SearchScreen from "./screens/SearchScreen";
import SettingsScreen from "./screens/SettingsScreen";
import VersesScreen from "./screens/VersesScreen";

/**
 * The native shell's tabs for the TabbedShellPage frame (extracted
 * from App for max-lines, like TabButton was before it): each tab's
 * label and its screen, composed as data for the frame.
 */
export function shellTabs(
  store: MemorizeStore,
  dataSource: ScriptureDataSource,
  syncController: SyncController | null = null,
): TabbedShellPageTab[] {
  return [
    {
      id: "verses",
      label: i18n._({ id: "tab.verses", message: "Verses" }),
      content: <VersesScreen store={store} />,
    },
    {
      id: "search",
      label: i18n._({ id: "tab.search", message: "Search" }),
      content: <SearchScreen store={store} dataSource={dataSource} usingDemo />,
    },
    {
      id: "review",
      label: i18n._({ id: "tab.review", message: "Review" }),
      content: <ReviewScreen store={store} />,
    },
    {
      id: "settings",
      label: i18n._({ id: "tab.settings", message: "Settings" }),
      content: <SettingsScreen store={store} syncController={syncController} />,
    },
  ];
}
