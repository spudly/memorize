/**
 * Node module-customization hooks for
 * MemorizationSessionPage.test.ts: redirects the "@spudly/ui"
 * specifier to the local spudlyUiStub module (same directory as
 * the importing page file) so the page's element tree can be
 * inspected in a plain Node test process. Registered by the
 * test file via node:module register() before it dynamically
 * imports the page — the pattern the design system's own
 * contract tests use (test/registerSvgStub.ts there).
 */
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

type ResolveContext = {
  parentURL?: string;
  conditions: string[];
  importAttributes: Record<string, string>;
};

type ResolveResult = { url: string; shortCircuit?: boolean };

export async function resolve(
  specifier: string,
  context: ResolveContext,
  nextResolve: (specifier: string, context: ResolveContext) => Promise<ResolveResult>,
): Promise<ResolveResult> {
  if (specifier === "@spudly/ui" && context.parentURL) {
    const dir = dirname(fileURLToPath(context.parentURL));
    return { url: pathToFileURL(join(dir, "spudlyUiStub.ts")).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
