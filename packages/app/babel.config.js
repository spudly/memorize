/* eslint-disable import-x/no-commonjs, no-undef -- Babel configs are loaded by Babel/Metro as CommonJS; this file cannot be an ES module. */
// Babel config for @emindray/app (#110): previously Expo defaults
// (no committed config). The Lingui macro plugin is required so
// t/Trans/Plural macros compile under Metro/Hermes on RN 0.88 —
// validated in the #110 spike (see docs/voice.md companion issue
// comment): the Plural macro compiles to an ICU plural descriptor.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    // react-native-worklets (Reanimated 4, a @storybook/react-native
    // peer brought in by the on-device Storybook, #180) requires its
    // Babel plugin, listed last.
    plugins: ["@lingui/babel-plugin-lingui-macro", "react-native-worklets/plugin"],
  };
};
