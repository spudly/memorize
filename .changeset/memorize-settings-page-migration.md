---
"@emindray/web": patch
"@emindray/app": patch
"@emindray/client": patch
---

Migrate MemorizeSettingsPage from @spudly/ui into this repo (memorize #183, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. It consumes no DS-internal views — it renders only its "Settings" heading — while its widgets (ScreenContainer, Text) stay on @spudly/ui. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189) and MemorizeReviewPage (#191): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. SettingsScreen (app) and SettingsTab (web) import the page from @emindray/client.
