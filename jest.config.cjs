// Root Jest config (issue #108): Jest configuration lives at the repo
// root per Stephen's colocation convention rulings (2026-11-07). One
// project per package that runs Jest; each package's `test` script
// invokes this config with its project selected, e.g.
// `jest --config ../../jest.config.cjs --selectProjects client`.
//
// @swc/jest is transpile-only (ts-jest needs the TS JS compiler API,
// which native TypeScript 7 no longer exposes). Type safety stays
// enforced by `npm run typecheck` under TS7.
const transform = {
  "^.+\\.ts$": [
    "@swc/jest",
    {
      jsc: {
        parser: { syntax: "typescript", tsx: false },
        target: "es2022",
      },
      module: { type: "commonjs" },
    },
  ],
};

// The app package's i18n modules (#110) import @lingui/core, which is
// ESM-only; Jest's CommonJS registry cannot require it untransformed.
// The app project therefore also transpiles the Lingui ESM packages
// in node_modules to CommonJS. (The client project imports no Lingui
// code and keeps the plain transform.)
// The client project also hosts the .tsx MemorizationSessionPage
// (#190), so its transform covers .tsx as well as .ts.
const esmTransform = [
  "@swc/jest",
  {
    jsc: {
      parser: { syntax: "ecmascript" },
      target: "es2022",
    },
    module: { type: "commonjs" },
  },
];

const appTransform = {
  ...transform,
  "^.+\\.mjs$": esmTransform,
  "^.+\\.js$": esmTransform,
  // The app project hosts the .tsx screens and auth surface whose
  // colocated Jest suites (#211 tranche 9) import them directly, so
  // its transform covers .tsx as well as .ts, mirroring the client
  // project's tsx transform below.
  "^.+\\.tsx$": [
    "@swc/jest",
    {
      jsc: {
        parser: { syntax: "typescript", tsx: true },
        transform: { react: { runtime: "automatic" } },
        target: "es2022",
      },
      module: { type: "commonjs" },
    },
  ],
};

const os = require("node:os");
const path = require("node:path");

module.exports = {
  // Cap the local worker pool: Jest sizes its pool from the host's
  // reported core count, which oversubscribes constrained dev machines
  // (a host reporting 4 cores behind a much smaller CPU allocation gets
  // a pool that thrashes instead of helping). maxWorkers is a global
  // option, so set here it governs the shared pool across both projects
  // below. The local cap is the lesser of 2 and Jest's own default
  // sizing (cores − 1), so a one-CPU machine keeps its single worker.
  // In CI the option is omitted entirely, leaving Jest's default —
  // and CI parallelism — exactly as before.
  ...(process.env.CI
    ? {}
    : { maxWorkers: Math.max(1, Math.min(2, os.availableParallelism() - 1)) }),
  projects: [
    {
      displayName: "client",
      rootDir: "<rootDir>/packages/client",
      testEnvironment: "node",
      testMatch: ["<rootDir>/src/**/*.test.ts"],
      // The MemorizationSessionPage contract test (#181/#190)
      // runs here like every other client suite: its page imports
      // @spudly/ui, whose published entry a plain Node process
      // cannot parse, so this project maps that specifier to the
      // local spudlyUiStub. No other client module imports
      // @spudly/ui (the engine barrel stays free of it), so the
      // mapper affects only the page and its contract test.
      moduleNameMapper: {
        "^@spudly/ui/(pages|widgets|views|icons|contexts|themes|tokens|voice|tamagui\\.config)$":
          path.join(__dirname, "packages/client/src/spudlyUiStub.ts"),
        // The migrated BoundedList (#182) imports react-native,
        // whose published entry a plain Node process likewise
        // cannot parse; the contract tests inspect element
        // trees and never render the FlatList.
        "^react-native$": path.join(__dirname, "packages/client/src/reactNativeStub.ts"),
      },
      transform: {
        ...transform,
        "^.+\\.tsx$": [
          "@swc/jest",
          {
            jsc: {
              parser: { syntax: "typescript", tsx: true },
              transform: { react: { runtime: "automatic" } },
              target: "es2022",
            },
            module: { type: "commonjs" },
          },
        ],
      },
    },
    {
      displayName: "app",
      rootDir: "<rootDir>/packages/app",
      testEnvironment: "node",
      testMatch: ["<rootDir>/src/**/*.test.ts"],
      // The behavioral host tests run under node --test via tsx
      // (the app package's `test` script lists them explicitly); Jest
      // must not also collect them — they register node:test cases,
      // not Jest suites.
      testPathIgnorePatterns: [
        "/node_modules/",
        String.raw`<rootDir>/src/App\.test\.ts$`,
        String.raw`<rootDir>/src/screens/ReviewScreen\.test\.ts$`,
        String.raw`<rootDir>/src/auth/authLink\.test\.ts$`,
      ],
      transform: appTransform,
      transformIgnorePatterns: ["node_modules/(?!(@lingui|@messageformat|@noble)/)"],
    },
  ],
};
