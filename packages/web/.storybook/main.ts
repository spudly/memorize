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

// react-native-svg's three PEG.js parsers are CommonJS-only files
// (a single `module.exports = { parse, SyntaxError }`) inside its ESM
// module tree. The production bundler's CJS interop handles them, but
// Vite dev serves the package's files raw (it is excluded from
// pre-bundling — see optimizeDeps below), so the browser hits
// "does not provide an export named 'parse'". This serve-only plugin
// wraps those exact files with a local CommonJS shim and re-exports
// the parser as ESM. The build is untouched (apply: "serve").
// Mirrors the design system's web Storybook (.storybook/main.ts in
// spudly/design-system), which carries the same plugin.
const rnsvgPegParserPattern =
  /react-native-svg\/lib\/module\/(?:lib\/extract\/(?:transform|transformToRn)|filter-image\/extract\/extractFiltersString)\.js(?:\?.*)?$/;
const rnsvgPegCjsPlugin = {
  name: "rnsvg-peg-cjs-exports",
  apply: "serve" as const,
  transform(code: string, id: string) {
    if (!rnsvgPegParserPattern.test(id)) return null;
    return [
      "const module = { exports: {} };",
      code.replace('"use strict";', ""),
      "export const parse = module.exports.parse;",
      "export const SyntaxError = module.exports.SyntaxError;",
      "export default module.exports;",
    ].join("\n");
  },
};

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
  // Docgen must go through the TypeScript compiler, not
  // react-docgen (#271): react-docgen follows the react-native
  // type imports in shared client components (BoundedList's
  // ListRenderItem, NativeSyntheticEvent, …) into react-native's
  // Flow-typed index.js and dies on its Flow syntax
  // (`} as ReactNativePublicAPI;`). Its react-native-web fallback
  // only fires when react-native resolves to the hoisted root
  // copy; a fresh install nests react-native under packages/client,
  // where no react-native-web sibling exists, so CI builds fail
  // while warm local ones pass. Storybook 10 met this with
  // `typescript.reactDocgen: "react-docgen-typescript"`, which
  // read the same props through react-native's generated .d.ts
  // types instead. Storybook 11 deprecates that builder docgen
  // (removed in Storybook 12) in favour of the docgen server,
  // which extracts props on the server with the TypeScript
  // compiler API / Language Service — the same .d.ts-based path,
  // never react-docgen's import-following — so it preserves the
  // #271 behaviour. It is on by default for @storybook/react-vite;
  // set it explicitly so the requirement stays visible.
  features: {
    docgenServer: true,
  },
  viteFinal: (config) => {
    return {
      ...config,
      plugins: [...(config.plugins ?? []), rnsvgPegCjsPlugin],
      resolve: storybookResolve(config.resolve),
      define: {
        ...config.define,
        ...tamaguiDefine,
        // React Native's __DEV__ global: Metro defines it, Vite does
        // not, and React Native library code in the story graph
        // (@react-native-picker/picker's UnimplementedView, reached
        // through @spudly/ui) reads it at module scope, so dev
        // rendering dies with "ReferenceError: __DEV__ is not
        // defined". Storybook dev is a development build, so true.
        __DEV__: JSON.stringify(true),
      },
      optimizeDeps: {
        ...config.optimizeDeps,
        // react-native-svg must not be pre-bundled: pre-bundling
        // resolves its native entry (see the extensions note above).
        exclude: [...(config.optimizeDeps?.exclude ?? []), "react-native-svg"],
        // Pre-bundled deps do not see the top-level define above:
        // Vite 8's dep optimizer runs on Rolldown, whose transform
        // define is where defines reach pre-bundled chunks (the
        // @react-native-picker chunk that reads __DEV__ is one).
        // Same propagation the design system's Storybook applies
        // to its Tamagui defines.
        rolldownOptions: {
          ...config.optimizeDeps?.rolldownOptions,
          transform: {
            ...config.optimizeDeps?.rolldownOptions?.transform,
            define: {
              ...config.optimizeDeps?.rolldownOptions?.transform?.define,
              ...tamaguiDefine,
              __DEV__: JSON.stringify(true),
            },
          },
        },
      },
    };
  },
};

export default config;
