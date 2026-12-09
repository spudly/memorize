import type { Preview } from "@storybook/react";
import { TamaguiProvider } from "tamagui";

import { webTamaguiConfig } from "../src/tamaguiConfig";
import "../src/index.css";

// Storybook-owned preview: the Tamagui config is the web app's own
// (src/tamaguiConfig.ts) — created in app-owned code, as Tamagui v3
// requires (see that module's comment) — and stories render inside
// the same provider the app mounts, with a light/dark toolbar global.
const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Color scheme",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
  },
  decorators: [
    (Story, context) => (
      <TamaguiProvider config={webTamaguiConfig} defaultTheme={context.globals.theme as string}>
        <Story />
      </TamaguiProvider>
    ),
  ],
};

export default preview;
