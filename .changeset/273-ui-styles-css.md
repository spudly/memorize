---
"@emindray/web": patch
---

Adopt the @spudly/ui per-brand Tamagui configuration stylesheet (#273, DS #1254/#1260): import `@spudly/ui/styles/emindray.css` in the web entry ahead of the app's own CSS so Vite folds it into the content-hashed bundle stylesheet, and set the `TAMAGUI_DID_OUTPUT_CSS` define in the Vite client config so TamaguiProvider stops generating the same configuration block inline on every load.
