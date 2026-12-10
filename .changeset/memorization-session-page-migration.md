---
"@emindray/web": patch
"@emindray/app": patch
"@emindray/client": patch
---

Migrate MemorizationSessionPage from @spudly/ui into this repo (memorize #181, DS #1137) and consolidate it under memorize #190: packages/core is renamed to @emindray/client (packages/client), which gains @spudly/ui and react as dependencies so it can host pages, and the page — with its stories and contract test — now lives there as a single copy. DrillView (web) and DrillScreen (app) import it from @emindray/client; the twin host copies are deleted and no @emindray/core references remain. Adapted to @spudly/ui 17.2.0: that release exports no footer shell, so the page renders its content directly (the hosts compose it inside their own shells and never supplied the DS page's footer/header data), and ProfilePage's removed rendered-sections slot means the hosts render their sync section after the page instead of inside it. Also supply the DS voice object (DS #539) the 17.2.0 components require: @emindray/client now exports emindrayVoice and both hosts mount VoiceProvider at the root — without it, useVoice components (Alert, BackLink, the auth pages) throw, which had left the demo Search tab stuck on its loading skeleton.
