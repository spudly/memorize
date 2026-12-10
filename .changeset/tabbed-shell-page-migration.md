---
"@emindray/web": patch
"@emindray/app": patch
"@emindray/client": patch
---

Migrate TabbedShellPage from @spudly/ui into this repo (memorize #185, DS #1137): the tabbed shell frame now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its genuinely reused widgets (AppTopBar, Button, Row, ScreenContainer, Tabs) stay on @spudly/ui; the DS-internal views it composes — tabIconsById, LazySlot with its ChunkErrorBoundary, StatusMessage, ConsentBannerView, and InstallBannerView — copy with it, since @spudly/ui does not export views. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189), MemorizeReviewPage (#191), MemorizeSettingsPage (#192), and MyVersesPage (#193): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer prop neither host ever supplied. Both hosts' App shells (app and web) import the page from @emindray/client.
