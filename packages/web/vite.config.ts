import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";

import react from "@vitejs/plugin-react";
import { lingui, linguiTransformerBabelPreset } from "@lingui/vite-plugin";
import babel from "@rolldown/plugin-babel";
import { defineConfig, loadEnv } from "vite";
import type { Plugin, UserConfig } from "vite";

import { handleGospelRequest } from "./api/_handler.js";

function buildProxyRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === "string") {
      headers.set(name, value);
    } else if (Array.isArray(value)) {
      headers.set(name, value.join(", "));
    }
  }
  return new Request(`http://${req.headers.host ?? "localhost"}${req.url ?? ""}`, {
    method: req.method ?? "GET",
    headers,
  });
}

async function forwardToGospelHandler(
  req: IncomingMessage,
  res: ServerResponse,
  serverKey: string | undefined,
): Promise<void> {
  try {
    const response = await handleGospelRequest(buildProxyRequest(req), serverKey);
    // Buffer the body before sending headers: if reading it failed,
    // headers would already be sent and the 500 below could not be
    // written (ERR_HTTP_HEADERS_SENT).
    const body = new Uint8Array(await response.arrayBuffer());
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(body);
  } catch {
    if (!res.headersSent) {
      res.writeHead(500, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Dev proxy error" }));
    }
  }
}

function gospelApiMiddleware(
  req: IncomingMessage,
  res: ServerResponse,
  next: (err?: unknown) => void,
  serverKey: string | undefined,
): void {
  const path = req.url?.split("?")[0] ?? "";
  if (path !== "/api" && !path.startsWith("/api/")) {
    next();
    return;
  }
  forwardToGospelHandler(req, res, serverKey).catch(() => {
    // forwardToGospelHandler already converts every failure into
    // a 500 response; this handler only keeps the call from
    // floating if that contract is ever broken.
  });
}

/**
 * Dev/preview stand-in for the Vercel edge function in api/[...path].ts. Without it, /api/*
 * falls through to the SPA fallback and returns index.html. It runs the same shared handler
 * (api/_handler.ts) in-process, so local behavior matches production: same endpoint
 * allowlist, same key rules. The server key is resolved once per config load (shell env
 * first, then packages/web/.env.local, mirroring the Vercel secret) and passed to the handler
 * explicitly — deliberately NOT written into process.env, so editing .env.local and reloading
 * the config can never leave a stale key behind. With no key set, the client's own
 * Authorization header is passed through.
 */
function gospelApiDevProxy(serverKey: string | undefined): Plugin {
  const middleware = (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => {
    gospelApiMiddleware(req, res, next, serverKey);
  };
  return {
    name: "gospel-api-dev-proxy",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

function webPlugins(gospelServerKey: string | undefined): NonNullable<UserConfig["plugins"]> {
  return [
    // Lingui (#110): @vitejs/plugin-react v6 is OXC-based with no
    // babel option, so the macro transform runs through
    // @rolldown/plugin-babel with Lingui's preset; the Vite plugin
    // compiles .po catalogs on the fly for any direct .po imports.
    react(),
    lingui(),
    babel({ presets: [linguiTransformerBabelPreset()] }),
    gospelApiDevProxy(gospelServerKey),
  ];
}

function webBuildOptions(): NonNullable<UserConfig["build"]> {
  return {
    rolldownOptions: {
      output: {
        // Vendor splitting (memorize#54, Option B): keep the framework and
        // design-system runtime out of the app entry chunk so the entry
        // stays small and the vendor chunks cache across app releases.
        // Combined with the lazy tab surfaces in App.tsx, no single chunk
        // exceeds Vite's 500 kB warning threshold.
        codeSplitting: {
          groups: [
            {
              name: "vendor-react",
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: "vendor-ui",
              test: /node_modules[\\/](@spudly[\\/]ui|@tamagui|tamagui|react-native-web|@floating-ui|react-native-svg)[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  };
}

// Platform extensions, web first: react-native-svg (which
// @spudly/ui's icons module uses) ships parallel .web.js builds
// of its entry and element files; without this, Vite resolves
// the native entry, whose fabric components import
// codegenNativeComponent from "react-native" — which the
// react-native-web alias below cannot provide, and the build
// fails with MISSING_EXPORT errors. (The @spudly/ui 5.0.0
// pages all wrap in the BigFooter shell, whose icons pull
// react-native-svg into every page's graph.)
const WEB_EXTENSIONS = [
  ".web.tsx",
  ".web.ts",
  ".web.jsx",
  ".web.js",
  ".mjs",
  ".mts",
  ".tsx",
  ".ts",
  ".jsx",
  ".js",
  ".json",
];

function webResolveOptions(
  svgSoundModuleStub: string,
  assetsRegistryStub: string,
  reactNativeWebEntry: string,
): NonNullable<UserConfig["resolve"]> {
  return {
    // Keep workspace symlinks (node_modules/@emindray/* -> packages/*) intact
    // so the CommonJS transform applies to @emindray/client's dist output.
    preserveSymlinks: true,
    // One @spudly/ui instance only (#205): npm installs a physical copy
    // under each workspace package, and @emindray/client's dist resolves
    // its own copy while this app resolves its — two copies split the
    // DS's React contexts, so the root VoiceProvider (@spudly/ui 18's
    // useVoice throws without one, #539) never reaches the client's
    // pages and every non-initial tab surface crashes on first render.
    dedupe: ["@spudly/ui"],
    extensions: WEB_EXTENSIONS,
    alias: [
      // react-native-svg's sound module is native-only and breaks
      // the web build (TurboModuleRegistry is not exported by
      // react-native-web) — see scripts/svgSoundModuleStub.ts.
      // This entry must precede the react-native alias below.
      { find: /^.*NativeSvgSoundModule(\.js)?$/, replacement: svgSoundModuleStub },
      // react-native-svg's web build imports
      // @react-native/assets-registry/registry, which is not in
      // this repo's dependency tree — see
      // scripts/assetsRegistryStub.ts.
      { find: /^@react-native\/assets-registry\/registry$/, replacement: assetsRegistryStub },
      // @spudly/ui's component graph pulls in react-native (via
      // react-native-svg and friends); on web it resolves to
      // react-native-web — the same substitution the design system's
      // web Storybook and the eciperay web build make. Exact-name
      // alias only: subpath imports (react-native/...) are not used
      // and must not be rewritten.
      // The replacement must be the absolute entry path, not the
      // bare "react-native-web" specifier: Vite 8.4.4 / Rolldown
      // 1.5.1's builtin vite-alias plugin no longer re-resolves a
      // bare replacement (it warns "rewrote react-native to
      // react-native-web but was not an absolute path"), leaving
      // the rewritten id unloadable from importers such as
      // react-native-svg (UNLOADABLE_DEPENDENCY) while direct
      // react-native-web imports from packages that cannot resolve
      // it from their own location (e.g. @react-native-picker/picker
      // at the workspace root, where react-native-web is not
      // installed) resolve as external (INVALID_EXTERNAL_ID).
      // Aliasing react-native-web itself to the same absolute
      // entry makes every import converge on one non-external module.
      { find: /^react-native$/, replacement: reactNativeWebEntry },
      { find: /^react-native-web$/, replacement: reactNativeWebEntry },
    ],
  };
}

export default defineConfig(({ mode }) => {
  // Resolve the server key fresh on every config load: a key in the shell
  // environment wins over packages/web/.env.local. The value is handed to
  // the dev plugin (and from there to the shared handler) without touching
  // process.env, so reloads always see the current file contents.
  const fileEnv = loadEnv(mode, process.cwd(), "GOSPEL_ENGINE_");
  const gospelServerKey = process.env.GOSPEL_ENGINE_API_KEY ?? fileEnv.GOSPEL_ENGINE_API_KEY;
  // Absolute paths for the react-native-svg web stubs below: the
  // aliases replace the whole import specifier, so a relative
  // replacement would be resolved against the importing file inside
  // react-native-svg and miss. Mirrors the design system's own web
  // Storybook wiring (.storybook/main.ts in spudly/design-system),
  // which consumes @spudly/ui pages the same way.
  const svgSoundModuleStub = join(process.cwd(), "scripts/svgSoundModuleStub.ts");
  const assetsRegistryStub = join(process.cwd(), "scripts/assetsRegistryStub.ts");
  const reactNativeWebEntry = join(process.cwd(), "node_modules/react-native-web/dist/index.js");
  return {
    plugins: webPlugins(gospelServerKey),
    // The Tamagui configuration CSS is output as the static
    // @spudly/ui/styles/emindray.css file imported by the entry
    // (#273), so TamaguiProvider must not also emit it inline.
    // Memorize's web app has no separate SSR bundle build — this
    // Vite config is the only production web bundler, so this is
    // the sole define site; the Storybook config keeps its own
    // empty define because its preview does not import the
    // stylesheet and still relies on the provider's inline block.
    define: {
      "process.env.TAMAGUI_DID_OUTPUT_CSS": JSON.stringify("1"),
    },
    build: webBuildOptions(),
    server: { port: 5173 },
    resolve: webResolveOptions(svgSoundModuleStub, assetsRegistryStub, reactNativeWebEntry),
  };
});
