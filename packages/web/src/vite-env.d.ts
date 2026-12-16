/// <reference types="vite/client" />

// Tests re-import a module under a query-suffixed specifier (e.g.
// `./auth?configured=1`) so a second copy loads with different
// load-time state; the query variant carries the base module's types.
declare module "*?configured=1" {
  export const AUTH_HREFS: (typeof import("./lib/auth"))["AUTH_HREFS"];
  export const authStore: (typeof import("./lib/auth"))["authStore"];
}

// Vite's client types (import.meta.env and friends) are pulled in via this
// reference — scoped to the app sources in src/ — instead of a "types" entry
// in tsconfig.json. A tsconfig-level "types" entry applies to every program
// built from that config, including Vercel's separate compile of the api/
// edge functions, where the vite package is not resolvable and the build log
// showed error TS2688 (memorize #67).
