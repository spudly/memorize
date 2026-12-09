---
"@emindray/server": patch
---

Fix the server Docker build failing with "Missing: tailwindcss@4.3.5 from lock file": the repo resolves peers the legacy way via .npmrc (legacy-peer-deps=true), which the Docker build context does not include, so pass --legacy-peer-deps to the Dockerfile's npm ci to match the repo's install mode.
