---
"@emindray/app": patch
"@emindray/core": patch
"@emindray/types": patch
"@emindray/web": patch
---

Rename the app from Memorize to Emindray (#163, tranche 1): Expo name/slug/scheme and iOS bundle identifier / Android package are now `emindray` / `com.emindray.app`, workspace packages are now `@emindray/*`, deep links are built as `emindray://` (the drill-link parser still accepts the legacy `memorize://` scheme), and user-visible product strings (app titles, web page title, Lingui catalogs, README, voice doc) now say Emindray. Persisted storage keys (`memorize:data:v1`, `memorize:secrets:v1`, `memorize.locale`) are deliberately unchanged so existing users keep their data.
