/* eslint-disable import-x/no-commonjs, no-undef -- Metro configs are loaded as CommonJS. */
const path = require("node:path");

const { getDefaultConfig } = require("expo/metro-config");
const { withStorybook } = require("@storybook/react-native/metro/withStorybook");

const config = getDefaultConfig(__dirname);

// On-device Storybook (memorize #180): withStorybook wires the
// .rnstorybook config into Metro (story resolution + the websocket
// transport Chromatic's RN capture uses). It is enabled only when
// EXPO_PUBLIC_STORYBOOK_ENABLED=true, matching index.ts; production
// and ordinary dev bundles are untouched.
module.exports = withStorybook(config, {
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === "true",
  configPath: path.resolve(__dirname, "./.rnstorybook"),
});
