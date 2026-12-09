import type { StorybookConfig } from "@storybook/react-native";

// This host's on-device (React Native) Storybook (memorize #180,
// DS #1137 §2): the same CSF files the web Storybook renders
// (../src/**/*.stories.tsx), so the native suite cannot drift from
// the web suite. Migrated page stories move here with their page
// files (#181–#186).
const main: StorybookConfig = {
  stories: [
    "../src/**/*.stories.@(ts|tsx)",
    // The shared MemorizationSessionPage lives in @emindray/client
    // (#190); its stories render in this host Storybook too.
    "../../client/src/**/*.stories.@(ts|tsx)",
  ],
  // Required by Storybook Core when it loads this config server-side
  // (Chromatic's RN manifest generation fails without a framework
  // field); the on-device runtime ignores it.
  framework: "@storybook/react-native",
  deviceAddons: [
    "@storybook/addon-ondevice-controls",
    "@storybook/addon-ondevice-actions",
    "@storybook/addon-ondevice-backgrounds",
    "@storybook/addon-ondevice-notes",
  ],
};

export default main;
