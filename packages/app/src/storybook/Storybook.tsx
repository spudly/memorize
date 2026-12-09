import AsyncStorage from "@react-native-async-storage/async-storage";

import { view } from "../../.rnstorybook/storybook.requires";

// On-device Storybook root (memorize #180): mounted by index.ts
// only when EXPO_PUBLIC_STORYBOOK_ENABLED=true, so production
// bundles register the real App instead. The websocket options
// follow Chromatic's React Native visual-testing wiring (the
// Chromatic CLI sets the STORYBOOK_*/EXPO_PUBLIC_STORYBOOK_*
// variables when it builds the app); with them unset, websockets
// stay off and this is the ordinary on-device UI.
const StorybookUIRoot = view.getStorybookUI({
  enableWebsockets: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === "true",
  host: process.env.EXPO_PUBLIC_STORYBOOK_WEBSOCKET_HOST ?? "localhost",
  port: Number.parseInt(process.env.EXPO_PUBLIC_STORYBOOK_WEBSOCKET_PORT ?? "7007", 10),
  secured: process.env.EXPO_PUBLIC_STORYBOOK_WEBSOCKET_SECURED === "true",
  onDeviceUI: process.env.EXPO_PUBLIC_STORYBOOK_DISABLE_UI !== "true",
  shouldPersistSelection: true,
  storage: {
    getItem: (key: string) => AsyncStorage.getItem(key),
    setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  },
});

export default StorybookUIRoot;
