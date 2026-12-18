# Storybooks (web + native)

This host has its own two Storybooks (memorize #180, set up as the
DS #1137 page-migration prerequisite): migrated page stories move
with their page files into these Storybooks and run here. The
wiring mirrors the design system's Storybook/Chromatic setup; only
the hand-rolled DSVR system is not carried over (DS #1142).

## Web — packages/web

- Config: `packages/web/.storybook/` (`@storybook/react-vite`),
  stories glob `packages/web/src/**/*.stories.@(ts|tsx)`.
- Preview wraps stories in the web app's own Tamagui config
  (`src/tamaguiConfig.ts`) with a light/dark toolbar global.
- Run: `npm run storybook:web` (repo root) or `npm run storybook`
  in packages/web. Build: `npm run build-storybook:web`.

## Native — packages/app

- Config: `packages/app/.rnstorybook/` (`@storybook/react-native`),
  the same CSF story files as web (`packages/app/src/**/*.stories.*`).
- `storybook.requires.ts` is generated — regenerate after adding or
  moving stories: `npm run storybook:generate` in packages/app.
- The Storybook root (`src/storybook/Storybook.tsx`) mounts from
  `index.ts` only when `EXPO_PUBLIC_STORYBOOK_ENABLED=true`;
  `metro.config.js` enables the Storybook Metro wiring under the
  same flag. Production bundles register the real App.
- Run: `npm run storybook:native` (repo root).

## Chromatic

Two workflows mirror the design system's pair. Trigger model
(Stephen, 2026-12-17): every PR publishes its Storybook build to
Chromatic, publish-only — the job exits once the build uploads, so a
viewable Storybook exists for every change. Snapshot comparisons run
only on finalization PRs — the Version Packages PR
(`changeset-release/*`) and the release branch PR (`release/*`) —
while a release is being finalized (and on manual
`workflow_dispatch` runs for RN). TurboSnap scopes the web snapshot
runs:

- `.github/workflows/chromatic.yml` — web. Publishes `packages/web`'s
  Storybook via chromaui/action with `onlyChanged: true` on every PR;
  regular PRs pass `exitOnceUploaded`, and a finalization PR's run
  runs the full snapshot flow and carries the visual verdict.
- `.github/workflows/chromatic-rn.yml` — React Native. Two jobs: build
  the Storybook APK with `chromatic react-native-build`, then publish
  the prebuilt artifact with `chromatic --storybook-build-dir` from
  `packages/app`. Regular PRs publish with `--exit-once-uploaded`;
  finalization PRs and manual runs run the full snapshot flow.

Both secrets are one-time setup only Stephen can do (create the
Chromatic projects linked to this repo and store their tokens:
`CHROMATIC_PROJECT_TOKEN` for web, `CHROMATIC_RN_PROJECT_TOKEN` for
RN). Until they exist, the workflows' publish steps fail in their own
checks only; CI is unaffected.
