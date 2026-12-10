---
"@emindray/server": patch
---

Serve the web app from the Fly server (#198, mirroring Eciperay): in production the server now serves the built @emindray/web dist with an SPA fallback mounted after the /api routes (API paths never fall through to the SPA), the server Dockerfile builds @emindray/web and ships its dist in the image, and the server answers the web app's same-origin /api scripture-search proxy endpoints (search/get/list/related/citations) itself, injecting the GOSPEL_ENGINE_API_KEY secret server-side. PR previews deploy as Fly review apps (pr-<number>-emindray.fly.dev) instead of Vercel. Vercel retirement follows once Fly serving is verified in production and previews.
