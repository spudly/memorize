---
"@emindray/web": patch
"@emindray/app": patch
---

Migrate MemorizationSessionPage from @spudly/ui into this host (memorize #181, DS #1137): the page, its stories, and its contract test are copied from the design system into packages/web (src/components) and packages/app (src/screens), and DrillView / DrillScreen now render the host-local copies. The page's widget imports stay on @spudly/ui; it composes no DS views, so no view copies across. Behavior is unchanged.
