---
"@emindray/web": patch
"@emindray/app": patch
"@emindray/client": patch
---

Migrate VerseSearchPage from @spudly/ui into this repo (memorize #186, DS #1137): the page now lives in @emindray/client (memorize #190) as a single copy, with its stories and contract test. Its genuinely reused widgets (Alert, Button, Card, FieldRow, ScreenContainer, SearchField, Spinner, Text) stay on @spudly/ui; BoundedList and EmptyState are the host copies already migrated under #182 (the page's decorative EmptyState icon and announce flag are dropped with them, as in #191). Adapted to @spudly/ui 17.2.0 like MemorizationSessionPage (#189), MemorizeReviewPage (#191), MemorizeSettingsPage (#192), and MyVersesPage (#193): that release exports no footer shell, so the page renders its content directly in ScreenContainer and drops the footer/header props neither host ever supplied. SearchScreen (app) and SearchTab (web) import the page from @emindray/client.
