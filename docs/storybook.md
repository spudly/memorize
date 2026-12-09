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

Two label-gated workflows mirror the design system's trigger model
(expensive steps run on request at release finalization, never on
main pushes):

- `.github/workflows/chromatic.yml` — web Storybook; add the
  one-shot `visual-check` label to a PR to request a run
  (TurboSnap-scoped). Needs the `CHROMATIC_PROJECT_TOKEN` secret.
- `.github/workflows/chromatic-rn.yml` — React Native Storybook
  (separate Chromatic RN project, Android); add the one-shot
  `visual-check-rn` label to the release PR, or run it manually via
  workflow_dispatch. Needs the `CHROMATIC_RN_PROJECT_TOKEN` secret.

Both secrets are one-time setup only Stephen can do (create the
Chromatic projects linked to this repo and store their tokens).
Until they exist, the workflows' publish steps fail in their own
checks only; CI is unaffected.
