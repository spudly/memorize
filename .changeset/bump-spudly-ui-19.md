---
"@emindray/app": patch
"@emindray/client": patch
"@emindray/web": patch
---

Bump `@spudly/ui` from ^18 to ^19.3.0 (prerequisite for #273): the major bump is landed as its own reviewable PR ahead of the `@spudly/ui/styles.css` adoption in #273. The last shell blocker for v19 was already removed by #275, which absorbed `AppShellPage` (removed from @spudly/ui in v19) into `@emindray/client`. No source changes are included here — this PR is the dependency bump and lockfile update only.
