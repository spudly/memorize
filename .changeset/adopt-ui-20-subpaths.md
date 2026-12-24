---
"@emindray/app": patch
"@emindray/client": patch
"@emindray/web": patch
---

Bump `@spudly/ui` from ^19.3.0 to ^20.0.0 and adopt its subpath-only export surface (DS #1258 host migration, memorize #279): @spudly/ui 20.0.0 removes the root barrel, so every root import in this repo now resolves through the subpath that actually exports the symbol — pages (`@spudly/ui/pages`), widgets (`@spudly/ui/widgets`), views (`@spudly/ui/views`), icons (`@spudly/ui/icons`), themes (`@spudly/ui/themes`), tokens (`@spudly/ui/tokens`), voice (`@spudly/ui/voice`), and the Tamagui factory (`@spudly/ui/tamagui.config`). Test doubles follow the same split: the app and web suites mock the subpaths their screens import, and the client Jest project's moduleNameMapper maps each @spudly/ui subpath to the local spudlyUiStub. The existing `@spudly/ui/styles/emindray.css` import already matches a 20.0.0 subpath and is unchanged. No visual or behavior change is intended.
