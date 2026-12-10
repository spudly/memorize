---
"@emindray/web": patch
"@emindray/app": patch
"@emindray/client": patch
---

Migrate MemorizeReviewPage from @spudly/ui into this repo (memorize #182, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its DS-internal dependencies copy with it — BoundedList (pages/shared scaffolding) and EmptyState (a views/shared view, minus its decorative icon glyph and live-region prop, whose DS registries are not exported) — while its widgets stay on @spudly/ui. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. ReviewScreen (app) and ReviewTab (web) import the page from @emindray/client; @emindray/client gains a react-native dependency for the copied BoundedList.
