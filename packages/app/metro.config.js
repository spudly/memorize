/* eslint-disable import-x/no-commonjs, no-undef -- Metro configs are loaded as CommonJS. */
const fs = require("node:fs");
const path = require("node:path");

const { getDefaultConfig } = require("expo/metro-config");
const { withStorybook } = require("@storybook/react-native/metro/withStorybook");

const config = getDefaultConfig(__dirname);

// On-device Storybook (memorize #180): withStorybook wires the
// .rnstorybook config into Metro (story resolution + the websocket
// transport Chromatic's RN capture uses). It is enabled only when
// EXPO_PUBLIC_STORYBOOK_ENABLED=true, matching index.ts; production
// and ordinary dev bundles are untouched.
const storybookConfig = withStorybook(config, {
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === "true",
  configPath: path.resolve(__dirname, "./.rnstorybook"),
});

// @spudly/ui picker platform split (memorize #276): SelectField's
// compiled dist imports "./nativePicker.js", whose documented design
// expects Metro to select the sibling nativePicker.native.js (bare
// @react-native-picker/picker specifier, codegen-registered) ahead
// of it on native platforms. In this repo's Metro configuration the
// .native sibling is not selected for an import specifier that
// already carries an explicit ".js" extension, so the plain file
// is resolved instead:
// it loads the picker's compiled dist/module entry, whose
// AndroidDropdownPickerNativeComponent.js has lost the Flow generic
// carrying its component config, and @react-native/babel-plugin-
// codegen throws "Could not find component config for native
// component" during createBundleReleaseJsAndAssets (verified
// locally: a plain `expo export --platform android` of the app
// entry fails identically, so this is not Storybook-specific).
// Redirect that one specifier to its .native sibling on native
// platforms; web keeps the plain file exactly as @spudly/ui intends.
const innerResolveRequest = storybookConfig.resolver.resolveRequest;
storybookConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = innerResolveRequest ?? context.resolveRequest;
  // One @spudly/ui copy only on native (memorize #302): the
  // lockfile installs three separate physical copies of @spudly/ui
  // (under packages/app, packages/client, and packages/web), with
  // no hoisted root copy. App.tsx resolves VoiceProvider from the
  // app copy, while @emindray/client (packages/client/src) resolves
  // @spudly/ui/widgets and @spudly/ui/voice from the client copy —
  // two physical copies means two VoiceContext instances, so the
  // root VoiceProvider is invisible to the client's consumers and
  // useVoice throws "no VoiceProvider found" the moment a throwing
  // widget (the Search tab's demo-banner Alert) renders, crashing
  // the app to the launcher (CI run 52452110919 on PR #292). The
  // web build already dedupes this in vite.config.ts (#205); Metro
  // has no dedupe option, so resolve every "@spudly/ui" specifier
  // from this package's own copy instead: provider and consumers
  // then share one context instance. Web is left untouched (Vite,
  // not Metro, bundles it, and it already dedupes). Specifiers
  // Node cannot resolve from here (for example the bare package
  // name, which @spudly/ui's exports map does not expose) fall
  // through to Metro's normal resolution unchanged.
  if (
    platform !== "web" &&
    (moduleName === "@spudly/ui" || moduleName.startsWith("@spudly/ui/"))
  ) {
    try {
      const uiFile = require.resolve(moduleName, { paths: [__dirname] });
      return { type: "sourceFile", filePath: uiFile };
    } catch {
      // Fall through to the normal resolver below.
    }
  }
  if (platform !== "web" && moduleName.endsWith("nativePicker.js")) {
    const nativeFile = path.resolve(
      path.dirname(context.originModulePath),
      "nativePicker.native.js",
    );
    if (fs.existsSync(nativeFile)) {
      return { type: "sourceFile", filePath: nativeFile };
    }
  }
  return resolve(context, moduleName, platform);
};

module.exports = storybookConfig;
