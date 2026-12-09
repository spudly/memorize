import type { Preview } from "@storybook/react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TamaguiProvider } from "tamagui";

import { appTamaguiConfig } from "../src/tamaguiConfig";

// On-device mirror of the web preview: stories render inside the
// app's own Tamagui config (src/tamaguiConfig.ts) and safe-area
// provider, with a light/dark global.
const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Color scheme",
      defaultValue: "light",
    },
  },
  decorators: [
    (Story, context) => (
      <SafeAreaProvider>
        <TamaguiProvider config={appTamaguiConfig} defaultTheme={context.globals.theme as string}>
          <Story />
        </TamaguiProvider>
      </SafeAreaProvider>
    ),
  ],
};

export default preview;
