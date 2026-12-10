---
"@emindray/web": patch
"@emindray/app": patch
"@emindray/client": patch
---

Migrate MyVersesPage from @spudly/ui into this repo (memorize #184, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its genuinely reused widgets (Badge, Button, ButtonRow, Card, Col, LoadingCardRow, ScreenContainer, Text) stay on @spudly/ui; BoundedList and EmptyState are the host copies already migrated under #182 (the page's decorative EmptyState icon is dropped with them, as in #191), and LoadingScope — a DS-internal context @spudly/ui does not export, consumed only by this page — copies with it. Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189), MemorizeReviewPage (#191), and MemorizeSettingsPage (#192): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. VersesScreen (app) and VersesTab (web) import the page from @emindray/client.
