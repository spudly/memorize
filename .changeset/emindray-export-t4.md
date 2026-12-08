---
"@emindray/core": patch
"@emindray/app": patch
"@emindray/web": patch
---

Complete the Drive removal and hardening tranche (#149 T4): the Drive sync code itself was already gone (#96), so this tranche removes its last traces — stale Drive references in the core storage/sync comments and the Settings e2e header (Stephen corrected 2026-12-07: nothing was ever stored in Drive, so there is no Drive import). The legacy-secrets cleanup (`clearLegacySecrets`) is kept: it protects existing installs by deleting the pre-#101 API-key entry and is not Drive code. As the data-export escape hatch, @emindray/core gains `buildDataExport`/`serializeDataExport`, which build a portable JSON export of the user's verses, tombstones, and settings by explicitly picking fields — secrets can never be included, and unit tests prove extra secret-shaped fields on the runtime object are excluded. Both apps gain a "Your data / Export my data" section in Settings, available signed in or out: web downloads the JSON file, native shares it through React Native's built-in Share sheet. Sync error surfacing was verified already present in both SyncSections (the controller's `error` state is rendered, with `role="alert"` on web), so no change was needed there. The manual two-device end-to-end verification remains deferred to release finalization.
