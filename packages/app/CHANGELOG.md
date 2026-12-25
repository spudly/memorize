# @memorize/app

## 1.1.7

### Patch Changes

- 4770ebb: Bump `@spudly/ui` from ^19.3.0 to ^20.0.0 and adopt its subpath-only export surface (DS #1258 host migration, memorize #279): @spudly/ui 20.0.0 removes the root barrel, so every root import in this repo now resolves through the subpath that actually exports the symbol — pages (`@spudly/ui/pages`), widgets (`@spudly/ui/widgets`), views (`@spudly/ui/views`), icons (`@spudly/ui/icons`), themes (`@spudly/ui/themes`), tokens (`@spudly/ui/tokens`), voice (`@spudly/ui/voice`), and the Tamagui factory (`@spudly/ui/tamagui.config`). Test doubles follow the same split: the app and web suites mock the subpaths their screens import, and the client Jest project's moduleNameMapper maps each @spudly/ui subpath to the local spudlyUiStub. The existing `@spudly/ui/styles/emindray.css` import already matches a 20.0.0 subpath and is unchanged. No visual or behavior change is intended.
- 60dc35a: Bump `@spudly/ui` from ^18 to ^19.3.0 (prerequisite for #273): the major bump is landed as its own reviewable PR ahead of the `@spudly/ui/styles.css` adoption in #273. The last shell blocker for v19 was already removed by #275, which absorbed `AppShellPage` (removed from @spudly/ui in v19) into `@emindray/client`. No source changes are included here — this PR is the dependency bump and lockfile update only.
- Updated dependencies [c8f7ab8]
- Updated dependencies [4770ebb]
- Updated dependencies [60dc35a]
  - @emindray/client@1.1.7
  - @emindray/types@1.1.7

## 1.1.6

### Patch Changes

- cd30174: Internal lint tooling with no user-visible effect: adopt the shared `spudly/require-colocated-files` rule (#211 adoption tranche) by bumping @spudly/eslint-config from 0.10.0 to 1.1.0, which folds the rule into `base` at 'warn'. eslint.config.ts re-states the rule with its `ignore` option carrying today's known gaps — the union of the missingUnitTest (101) and missingStory (40) lists in scripts/coverageAllowlist.json, 103 modules — so the rule reports only new gaps while backfill tranches shrink the list. The bump also reconciles the config for 1.1.0: the standalone styling/stack rules now live under the `spudly/` plugin namespace, non-code files (Markdown step docs, YAML data) are ignored instead of parsed as code, and unicorn/prefer-ternary plus unicorn/prefer-default-parameters are held at 'warn' because unicorn v80 expanded their detection over pre-existing app code (their sites burn down in a dedicated tranche).
- 9792af4: Set up this host's own Storybooks (memorize #180, DS #1137 migration prerequisite): a web Storybook in packages/web (.storybook, @storybook/react-vite) and an on-device React Native Storybook in packages/app (.rnstorybook, @storybook/react-native, mounted from index.ts only when EXPO_PUBLIC_STORYBOOK_ENABLED=true), each with a starter SignInPage story, plus label-gated Chromatic workflows (chromatic.yml / chromatic-rn.yml) mirroring the design system's.
- 0778368: Migrate MemorizationSessionPage from @spudly/ui into this repo (memorize #181, DS #1137) and consolidate it under memorize #190: packages/core is renamed to @emindray/client (packages/client), which gains @spudly/ui and react as dependencies so it can host pages, and the page — with its stories and contract test — now lives there as a single copy. DrillView (web) and DrillScreen (app) import it from @emindray/client; the twin host copies are deleted and no @emindray/core references remain. Adapted to @spudly/ui 17.2.0: that release exports no footer shell, so the page renders its content directly (the hosts compose it inside their own shells and never supplied the DS page's footer/header data), and ProfilePage's removed rendered-sections slot means the hosts render their sync section after the page instead of inside it. Also supply the DS voice object (DS #539) the 17.2.0 components require: @emindray/client now exports emindrayVoice and both hosts mount VoiceProvider at the root — without it, useVoice components (Alert, BackLink, the auth pages) throw, which had left the demo Search tab stuck on its loading skeleton.
- dd854e8: Migrate MemorizeReviewPage from @spudly/ui into this repo (memorize #182, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its DS-internal dependencies copy with it — BoundedList (pages/shared scaffolding) and EmptyState (a views/shared view, minus its decorative icon glyph and live-region prop, whose DS registries are not exported) — while its widgets stay on @spudly/ui. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. ReviewScreen (app) and ReviewTab (web) import the page from @emindray/client; @emindray/client gains a react-native dependency for the copied BoundedList.
- ec7cf53: Migrate MemorizeSettingsPage from @spudly/ui into this repo (memorize #183, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. It consumes no DS-internal views — it renders only its "Settings" heading — while its widgets (ScreenContainer, Text) stay on @spudly/ui. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189) and MemorizeReviewPage (#191): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. SettingsScreen (app) and SettingsTab (web) import the page from @emindray/client.
- d16490f: Migrate MyVersesPage from @spudly/ui into this repo (memorize #184, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its genuinely reused widgets (Badge, Button, ButtonRow, Card, Col, LoadingCardRow, ScreenContainer, Text) stay on @spudly/ui; BoundedList and EmptyState are the host copies already migrated under #182 (the page's decorative EmptyState icon is dropped with them, as in #191), and LoadingScope — a DS-internal context @spudly/ui does not export, consumed only by this page — copies with it. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189), MemorizeReviewPage (#191), and MemorizeSettingsPage (#192): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. VersesScreen (app) and VersesTab (web) import the page from @emindray/client.
- 8d8af58: Adopt the shared native navigation model (memorize #205, DS #1178/#1181): @spudly/ui bumps to ^18.0.0, whose AppShellPage carries the new Emindray section kinds and the immersive tab-bar presentation. @emindray/client's AppShellPage gains the native tab-bar form — sections pass as data (id, label, type, content) with the active section id and an onTabSelect callback, and the DS shell renders its own bottom bar. All four tabs are typed on both hosts (verses, find for search, review, settings) so they render DS icons instead of label-only. The native host migrates from TabbedShellPage to AppShellPage; the memorization drill and signed-in auth surfaces stay the immersive override (activeTabId null, no tab bar, memorize://drill/<id> deep links unchanged).
- d9cefed: Fix the Android release build failing with "Could not find component config for native component" for @react-native-picker/picker (#240): declare @react-native-picker/picker (^2.13.1, resolving to the already-installed 2.13.4) as a direct dependency of @emindray/app, and add it to knip's ignoreDependencies for the app workspace (no app source imports it by name; the declaration exists for codegen discovery). It previously arrived only transitively via @spudly/ui, so React Native 0.88 codegen/autolinking — which discovers libraries from the app package's direct dependencies — never registered its codegenConfig (name "rnpicker", components in ./js, including RNCAndroidDialogPicker), and the release bundle step (:app:createBundleReleaseJsAndAssets) threw in @react-native/codegen's throwIfConfigNotfound. No user-visible change; this unblocks release finalization.
- 287c806: Fix the Android release build failing with "[Reanimated] React Native 0.88.1 version is not compatible with Reanimated 4.1.7" (#232): bump react-native-reanimated from ~4.1.1 (resolving to 4.1.7, whose peer range is React Native 0.78–0.82) to ~4.7.2 — the minimal Reanimated line supporting React Native 0.88 (peer range 0.86–0.88) — and bump its required peer react-native-worklets from ^0.5.1 to ^0.13.3 (Reanimated 4.7.x requires worklets 0.13.x, whose peer range is also React Native 0.86–0.88). No user-visible change; this unblocks release finalization.
- c0cdd6c: Migrate TabbedShellPage from @spudly/ui into this repo (memorize #185, DS #1137): the tabbed shell frame now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its genuinely reused widgets (AppTopBar, Button, Row, ScreenContainer, Tabs) stay on @spudly/ui; the DS-internal views it composes — tabIconsById, LazySlot with its ChunkErrorBoundary, StatusMessage, ConsentBannerView, and InstallBannerView — copy with it, since @spudly/ui does not export views. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189), MemorizeReviewPage (#191), MemorizeSettingsPage (#192), and MyVersesPage (#193): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer prop neither host ever supplied. Both hosts' App shells (app and web) import the page from @emindray/client.
- 99f4309: Migrate VerseSearchPage from @spudly/ui into this repo (memorize #186, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its genuinely reused widgets (Alert, Button, Card, FieldRow, ScreenContainer, SearchField, Spinner, Text) stay on @spudly/ui; BoundedList and EmptyState are the host copies already migrated under #182 (the page's decorative EmptyState icon and announce flag are dropped with them, as in #191). Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189), MemorizeReviewPage (#191), MemorizeSettingsPage (#192), and MyVersesPage (#193): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. SearchScreen (app) and SearchTab (web) import the page from @emindray/client.
- Updated dependencies [cd30174]
- Updated dependencies [0279e74]
- Updated dependencies [eb83324]
- Updated dependencies [d0cd988]
- Updated dependencies [0778368]
- Updated dependencies [dd854e8]
- Updated dependencies [ec7cf53]
- Updated dependencies [d16490f]
- Updated dependencies [8d8af58]
- Updated dependencies [f7a7c50]
- Updated dependencies [ac215ee]
- Updated dependencies [c0cdd6c]
- Updated dependencies [8ec6bba]
- Updated dependencies [99f4309]
  - @emindray/client@1.1.6
  - @emindray/types@1.1.6

## 1.1.5

### Patch Changes

- 2de40f8: Add email/password authentication (#149 tranche T2): @emindray/core gains a Supabase client factory (injectable storage, PKCE on native) and a framework-agnostic auth store exposing session + isLoading, with unit tests against a fake client. Both apps wrap in an AuthProvider and gain sign-up, sign-in, sign-out, and password-reset screens built on the @spudly/ui auth pages (deep-link routed on native, path routed on web), plus an Account section in Settings — signed-out shows the sign-in entry points, signed-in shows the user's email and Sign out. With no Supabase env configured, the apps run permanently signed out and behave exactly as before. No schema changes; the sync engine (T3) and Drive removal (T4) remain.
- 75aa918: Complete the Drive removal and hardening tranche (#149 T4): the Drive sync code itself was already gone (#96), so this tranche removes its last traces — stale Drive references in the core storage/sync comments and the Settings e2e header (Stephen corrected 2026-12-07: nothing was ever stored in Drive, so there is no Drive import). The legacy-secrets cleanup (`clearLegacySecrets`) is kept: it protects existing installs by deleting the pre-#101 API-key entry and is not Drive code. As the data-export escape hatch, @emindray/core gains `buildDataExport`/`serializeDataExport`, which build a portable JSON export of the user's verses, tombstones, and settings by explicitly picking fields — secrets can never be included, and unit tests prove extra secret-shaped fields on the runtime object are excluded. Both apps gain a "Your data / Export my data" section in Settings, available signed in or out: web downloads the JSON file, native shares it through React Native's built-in Share sheet. Sync error surfacing was verified already present in both SyncSections (the controller's `error` state is rendered, with `role="alert"` on web), so no change was needed there. The manual two-device end-to-end verification remains deferred to release finalization.
- 219d243: Add the sync engine (#149 tranche T3): MemorizedVerse gains a per-verse `updatedAt` (stamped by the store on every mutation; legacy verses default it from the blob `updatedAt` on load — AppData stays version 1) and AppData gains deletion tombstones. @emindray/core gains `sync.ts`: the §3.5 merge rules (per-record last-write-wins plus monotonic guards — reviewsCompleted max, status never regresses, memorizedAt earliest, lastReviewedAt latest, nextReviewAt recomputed, drill state from the later side; tombstone vs. newer-review resurrection; settings last-write-wins), a sync pass against an injectable client, an HTTP client for the Fly API server, and a controller wiring sign-in / debounced-mutation / foreground / manual triggers with the cursor persisted device-locally. The server gains `GET /api/sync/pull` and `POST /api/sync/push` behind requireAuth (user id from the verified JWT only), applying the same merge rules server-side over the T1 schema. Both apps' Settings Account sections gain a sync block (last synced + Sync now) when a server URL is configured. The first sync for an account runs the adoption merge over local on-device data only. Drive code is untouched by this tranche — its removal is completed by T4 in this same release.
- a59b79b: Rename the app from Memorize to Emindray (#163, tranche 1): Expo name/slug/scheme and iOS bundle identifier / Android package are now `emindray` / `com.emindray.app`, workspace packages are now `@emindray/*`, deep links are built as `emindray://` (the drill-link parser still accepts the legacy `memorize://` scheme), and user-visible product strings (app titles, web page title, Lingui catalogs, README, voice doc) now say Emindray. Persisted storage keys (`memorize:data:v1`, `memorize:secrets:v1`, `memorize.locale`) are deliberately unchanged, so web users keep their data. On native, the new bundle identifier / Android package means the renamed app installs as a new app and starts without data stored under the old identifier.
- Updated dependencies [2de40f8]
- Updated dependencies [75aa918]
- Updated dependencies [219d243]
- Updated dependencies [a59b79b]
  - @emindray/core@1.1.5
  - @emindray/types@1.1.5

## 1.1.4

### Patch Changes

- 2bbdf10: Fix verse mutations persisting fire-and-forget (#91): the store's verse
  mutations (add/remove verse, drill progress, drill completion, review
  recording) wrote to AsyncStorage via `void persist()`, so a mutation
  could be silently lost if the process died before the write landed. The
  mutations in @memorize/core now return the persistence promise, and the
  drill screens (app and web) await drill progress and drill completion.
  Completion is awaited before navigating back. The drill screens update
  the visible round and peeks before the progress save completes; a
  failed save shows a warning, but the updated progress stays visible.
  Saves are also
  serialized in the store: storage backends do not promise ordering for
  concurrent writes, and an older full snapshot landing after a newer
  one would silently revert it.
- Updated dependencies [2bbdf10]
  - @memorize/core@1.1.4
  - @memorize/types@1.1.4

## 1.1.3

### Patch Changes

- f52c512: Fix replacement characters (U+FFFD) showing in some search-result card
  text (#77): the gospel engine builds search snippets by slicing source
  text at a byte limit, so a multibyte character at the cut point reached
  the app as replacement characters (e.g. "…(2014), 46��…" on the
  "Chapter 2: Pray Always" card). Text mapped from the engine in
  @memorize/core now drops U+FFFD characters and unpaired surrogates,
  which render the same way, so cards show the readable excerpt text
  with its trailing "…" and no "��".
- Updated dependencies [f52c512]
  - @memorize/core@1.1.3
  - @memorize/types@1.1.3

## 1.1.2

### Patch Changes

- 6763990: Fix the production web build serving the built-in demo set to visitors
  without a local API key (#63): the Vercel deployment now compiles with
  VITE_USE_GOSPEL_PROXY=1 (committed .env.production, which Vite reads at
  build time, plus build-time env in vercel.json), so production search
  goes through the same-origin edge proxy to the full library and the
  Search tab no longer shows the demo notice in that state.
- d63d305: Fix full-library search returning keyword results for a nonsense
  reference (#70): a reference-shaped query naming an explicit verse
  (e.g. "Hezekiah 99:99") whose exact lookup finds nothing now returns
  no results instead of falling back to semantic search, which silently
  ignored the chapter/verse and matched the book name alone.
  Chapter-only references to a nonexistent chapter of a known book
  (e.g. "Ether 16") also return no results on a miss. Chapter-only
  queries that name no known book ("lesson 3") or end in a year-like
  4-digit number ("general conference 2024") are keyword searches and
  keep the semantic fallback, as do lookup errors other than a 400.
- fe75991: Fix full-library search cards rendering raw markdown/HTML markup in
  result text (#74): text mapped from the gospel engine is now converted
  to readable plain text in @memorize/core — markdown images keep their
  alt text, footnote `<sup>` markers and empty anchor tags are dropped,
  headings/emphasis/links keep their words, remaining HTML tags are
  stripped, and common entities are decoded. Scripture verse text is
  already plain. Whitespace is normalized and the text is trimmed.
- Updated dependencies [6763990]
- Updated dependencies [d63d305]
- Updated dependencies [fe75991]
  - @memorize/core@1.1.2
  - @memorize/types@1.1.2

## 1.1.1

### Patch Changes

- 8dacea3: In demo mode, the Search tab's placeholder now suggests a keyword the
  built-in demo set can actually match ("weakness", which finds
  Ether 12:27) instead of "charity", which returns no results in demo
  mode. Full-library mode keeps the original example. The demo notice
  and placeholder now follow the effective search source: in proxy
  builds (Vercel), a visitor without a local API key searches the full
  library, so the Search tab no longer describes the built-in demo set
  in that case.
- 149503c: On web, search results now confirm an add in place: after "Add to
  memorize list" is clicked, the result's button changes to a disabled
  "Added" state without leaving the Search tab, and a verse that is
  already in the library shows "Added" instead of an Add button (the add
  itself already deduped silently, so the button gave no signal either
  way). The native app's search screen is unchanged.
- eae2572: Web: the production bundle is code-split (memorize#54, Option B). The
  drill, search, review and settings surfaces load lazily on first
  navigation instead of shipping in the initial chunk, and the React and
  design-system/Tamagui runtime ships as separate vendor chunks. The app
  entry chunk drops from ~554 kB to ~25 kB, no chunk exceeds Vite's
  500 kB warning threshold, and the build no longer prints the chunk-size
  hint. No user-visible behavior changes.
- Updated dependencies [8dacea3]
- Updated dependencies [149503c]
- Updated dependencies [eae2572]
  - @memorize/core@1.1.1
  - @memorize/types@1.1.1

## 1.1.0

### Minor Changes

- b0fa449: Adopt changesets pending releases: the four @memorize/* packages are aligned
  to 1.0.0 (matching the app's expo.version) and versioned as one fixed group,
  so production deploys can be gated on a reviewed Pending Release PR instead
  of shipping on every merge.

### Patch Changes

- 314389b: Memorize web now runs on @spudly/ui 1.14.0 (from 0.4.1; the app package's
  dependency aligns to the same version). On web, the memorization drill's
  hidden-word blanks now flow inline within the verse text at every round
  instead of stacking as blocks that break the sentence apart. The inline
  messages in the drill, search, and settings tabs render with the design
  system's consolidated Alert component, and the web app creates its
  Tamagui config from the design system's current Memorize (Quiet Dawn)
  theme, with the Raleway and Alegreya typefaces loaded.
- Updated dependencies [314389b]
  - @memorize/core@1.1.0
  - @memorize/types@1.1.0
