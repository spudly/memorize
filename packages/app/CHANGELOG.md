# @memorize/app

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
