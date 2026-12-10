/**
 * Test double for @spudly/ui, mapped in only for
 * MemorizationSessionPage.test.ts by the client Jest project's
 * moduleNameMapper (jest.config.cjs at the repo root).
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
  href?: string;
  size?: string;
  variant?: string;
  children?: ReactNode;
}): null {
  return null;
}

export function Badge(_props: { tone?: string; children?: ReactNode }): null {
  return null;
}

export function LoadingCardRow(): null {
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

export function ButtonRow(_props: { children?: ReactNode }): null {
  return null;
}

export function Col(_props: {
  center?: boolean;
  middle?: boolean;
  gap?: string;
  p?: string;
  children?: ReactNode;
}): null {
  return null;
}

/**
 * Token scale stand-in: BoundedList (memorize #182) reads
 * `tokens.spacing` from @spudly/ui at module load to size
 * its separators and content inset. Only the spacing steps
 * BoundedList indexes are pinned here, at the DS scale's
 * values (spacing[n] = n * 4px).
 */
export const tokens = {
  spacing: [0, 4, 8, 12, 16, 20, 24, 28, 32],
};
