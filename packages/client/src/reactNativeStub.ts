/**
 * Test double for react-native, mapped in only for the
 * client Jest project (jest.config.cjs at the repo root).
 *
 * The migrated BoundedList (memorize #182) imports FlatList
 * and View from react-native, whose published entry a plain
 * Node test process cannot parse (the design system solves
 * the same problem with test/registerReactNativeStub.js).
 * The contract tests inspect element trees by component
 * identity and never render the FlatList, so inert named
 * functions are the whole surface needed here.
 */
import type { ReactNode } from "react";

export function FlatList(_props: Record<string, unknown>): null {
  return null;
}

export function View(_props: { children?: ReactNode }): null {
  return null;
}

/**
 * Platform stand-in: the copied ChunkErrorBoundary and
 * StatusMessage (memorize #185) read `Platform.OS` to derive
 * their web/native splits. The contract tests run on the web
 * side of those splits, so the stub reports "web".
 */
export const Platform = { OS: "web" };
