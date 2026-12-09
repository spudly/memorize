import { registerRootComponent } from "expo";

import App from "./src/App";

// Storybook (memorize #180): with EXPO_PUBLIC_STORYBOOK_ENABLED=true
// the on-device Storybook registers as the root instead of the app
// (the Storybook module is required lazily so production bundles
// never load it). Run it with `npm run storybook:react-native`.
if (process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === "true") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment -- lazy require keeps Storybook out of the production bundle's module graph; its default export is the Storybook root component.
  const StorybookUIRoot = require("./src/storybook/Storybook").default as typeof App;
  registerRootComponent(StorybookUIRoot);
} else {
  registerRootComponent(App);
}
