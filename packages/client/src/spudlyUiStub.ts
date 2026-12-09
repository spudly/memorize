/**
 * Test double for @spudly/ui, loaded only by
 * MemorizationSessionPage.test.ts through spudlyUiStub.hooks.ts.
 * (Consolidated into @emindray/client under memorize #190.)
 *
 * The migrated page imports its widgets from @spudly/ui, whose
 * published entry pulls in react-native and react-native-svg —
 * neither is importable in a plain Node test process (the design
 * system solves the same problem with test/registerSvgStub.js +
 * test/loadShellPage.ts). This stub stands in for exactly the
 * widget surface the page composes, as distinct named functions
 * so the contract test can assert the rendered element tree by
 * component identity, without rendering anything.
 */
import type { ReactNode } from "react";

export type BigFooterData = Record<string, unknown>;
export type BigFooterShellHeader = Record<string, unknown>;

type ShellProps = {
  footer?: BigFooterData;
  header?: BigFooterShellHeader;
  children?: ReactNode;
};

export function BigFooterShell(_props: ShellProps): null {
  return null;
}

export function ScreenContainer(_props: { children?: ReactNode }): null {
  return null;
}

export function BackLink(_props: { onPress?: () => void; href?: string }): null {
  return null;
}

export function BlankWord(_props: {
  word: string;
  revealed: boolean;
  onReveal?: () => void;
  index: number;
  total: number;
}): null {
  return null;
}

export function Button(_props: {
  onPress?: () => void;
  variant?: string;
  children?: ReactNode;
}): null {
  return null;
}

export function Card(_props: { children?: ReactNode }): null {
  return null;
}

export function Alert(_props: { severity?: string; children?: ReactNode }): null {
  return null;
}

export function StepDots(_props: { count: number; activeIndex: number }): null {
  return null;
}

export function Text(_props: { variant?: string; children?: ReactNode }): null {
  return null;
}

export function VerseText(_props: { children?: ReactNode }): null {
  return null;
}
