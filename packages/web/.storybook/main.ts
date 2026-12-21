import { join } from "node:path";

import type { StorybookConfig } from "@storybook/react-vite";
import type { UserConfig } from "vite";

// This host's web Storybook (memorize #180, DS #1137 §2): migrated
// page stories move here with their page files (#181–#186) and run
// against this host's own components and Tamagui config. The wiring
// mirrors the design system's web Storybook and this package's own
// vite.config.ts, which consume @spudly/ui the same way.

// Absolute paths (Storybook runs from packages/web): the aliases below
// replace the whole import specifier, so a relative replacement would
// be resolved against the importing file inside react-native-svg.
const svgSoundModuleStub = join(process.cwd(), "scripts/svgSoundModuleStub.ts");
const assetsRegistryStub = join(process.cwd(), "scripts/assetsRegistryStub.ts");
// Absolute react-native-web entry for the aliases below: Vite
// 8.4.4 / Rolldown 1.5.1's builtin vite-alias plugin no longer
// re-resolves a bare replacement specifier, leaving it unloadable
// (UNLOADABLE_DEPENDENCY) while direct react-native-web imports
// from packages that cannot resolve it from their own location
// resolve as external (INVALID_EXTERNAL_ID). Same fix as
// vite.config.ts — every import must converge on this one
// absolute, non-external module.
const reactNativeWebEntry = join(process.cwd(), "node_modules/react-native-web/dist/index.js");

// Tamagui reads process.env.* flags that do not exist in the browser;
// Vite only defines NODE_ENV for pre-bundled deps, so define the rest
// as empty strings (every use is a string comparison or truthiness
// check, so empty selects the default web behavior). Same list as
// the design system's Storybook.
const tamaguiEnvVars = [
  "DEBUG",
  "IS_STATIC",
  "TAMAGUI_BAIL_AFTER_SCANNING_X_CSS_RULES",
  "TAMAGUI_CSS_LAYER",
  "TAMAGUI_CSS_VARIABLE_PREFIX",
  "TAMAGUI_DID_OUTPUT_CSS",
  "TAMAGUI_DISABLE_NO_THEME_WARNING",
  "TAMAGUI_DISABLE_SLIDER_INTERVAL",
  "TAMAGUI_DOES_SSR_CSS",
  "TAMAGUI_DYNAMIC_COLOR_IOS",
  "TAMAGUI_ENABLE_STYLE_TOKEN_PROVENANCE",
  "TAMAGUI_ENVIRONMENT",
  "TAMAGUI_HEADLESS",
  "TAMAGUI_INSERT_SELECTOR_TRIES",
  "TAMAGUI_LAYOUT_FRAME_SKIP",
  "TAMAGUI_MEMOIZE_STYLED_HOC",
  "TAMAGUI_ONLAYOUT_PRETRANSFORM",
  "TAMAGUI_RNGH_PRESS_DELAY",
  "TAMAGUI_RUNTIME",
  "TAMAGUI_STACK_Z_INDEX_GLOBAL",
  "TAMAGUI_STYLE_INSERTION_WARNING_LIMIT",
  "TAMAGUI_TOKEN_PREFIX",
  "TAMAGUI_USE_WINDOW_DIMENSIONS_MAX_UPDATE_MS",
  "TEST_NATIVE_PLATFORM",
];

const tamaguiDefine = Object.fromEntries(
  tamaguiEnvVars.map((name) => [`process.env.${name}`, JSON.stringify("")]),
);

// Platform extensions, web first: react-native-svg ships parallel
// .web.js builds; without this Vite resolves the native entry, whose
// fabric components import codegenNativeComponent from
// "react-native", which the react-native-web alias cannot provide.
// Same as vite.config.ts.
const WEB_EXTENSIONS = [
  ".web.tsx",
  ".web.ts",
  ".web.jsx",
  ".web.js",
  ".mjs",
  ".mts",
  ".tsx",
  ".ts",
  ".jsx",
  ".js",
  ".json",
];

function storybookResolve(
  existing: UserConfig["resolve"],
): NonNullable<UserConfig["resolve"]> {
  return {
    ...existing,
    extensions: WEB_EXTENSIONS,
    alias: [
      // react-native-svg's sound module is native-only — see
      // scripts/svgSoundModuleStub.ts. Must precede the
      // react-native alias below.
      { find: /^.*NativeSvgSoundModule(\.js)?$/, replacement: svgSoundModuleStub },
      { find: /^@react-native\/assets-registry\/registry$/, replacement: assetsRegistryStub },
      { find: /^react-native$/, replacement: reactNativeWebEntry },
      { find: /^react-native-web$/, replacement: reactNativeWebEntry },
    ],
  };
}

const config: StorybookConfig = {
  stories: [
    "../src/**/*.stories.@(ts|tsx)",
    // The shared MemorizationSessionPage lives in @emindray/client
    // (#190); its stories render in this host Storybook.
    "../../client/src/**/*.stories.@(ts|tsx)",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  // Docgen must go through the TypeScript compiler, not the
  // default react-docgen (#271): react-docgen follows the
  // react-native type imports in shared client components
  // (BoundedList's ListRenderItem, NativeSyntheticEvent, …) into
  // react-native's Flow-typed index.js and dies on its Flow syntax
  // (`} as ReactNativePublicAPI;`). Its react-native-web fallback
  // only fires when react-native resolves to the hoisted root
  // copy; a fresh install nests react-native under packages/client,
  // where no react-native-web sibling exists, so CI builds fail
  // while warm local ones pass. react-docgen-typescript reads the
  // same props through react-native's generated .d.ts types
  // instead, which it parses cleanly.
  typescript: {
    reactDocgen: "react-docgen-typescript",
  },
  viteFinal: (config) => {
    return {
      ...config,
      resolve: storybookResolve(config.resolve),
      define: {
        ...config.define,
        ...tamaguiDefine,
      },
      optimizeDeps: {
        ...config.optimizeDeps,
        // react-native-svg must not be pre-bundled: pre-bundling
        // resolves its native entry (see the extensions note above).
        exclude: [...(config.optimizeDeps?.exclude ?? []), "react-native-svg"],
      },
    };
  },
};

export default config;
