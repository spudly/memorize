---
"@emindray/server": patch
---

Fix the Fly Docker builds failing at `npm ci` with E401 from GitHub Packages (#198): @spudly/ui requires an auth token even though the package is public, but the server Dockerfile and the Fly workflows never passed one into the build. The Dockerfile now writes the ${NODE_AUTH_TOKEN} .npmrc in both stages and mounts NODE_AUTH_TOKEN as a BuildKit secret for both `npm ci` steps, and the fly-review-apps and fly-deploy workflows pass it from the repo's PACKAGES_READ_TOKEN secret — the same pattern Eciperay's Fly builds use. No user-visible change; this unblocks PR review apps and the production Fly deploy.
