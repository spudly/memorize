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
  disabled?: boolean;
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

export function Alert(_props: {
  severity?: string;
  actions?: { label: string; onPress: () => void }[];
  children?: ReactNode;
}): null {
  return null;
}

export function FieldRow(_props: { children?: ReactNode }): null {
  return null;
}

export function SearchField(_props: {
  value?: string;
  onChangeText?: (value: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  grow?: boolean;
}): null {
  return null;
}

export function Spinner(_props: { label?: string }): null {
  return null;
}

export function StepDots(_props: { count: number; activeIndex: number }): null {
  return null;
}

export function Text(_props: {
  variant?: string;
  textAlign?: string;
  fontSize?: number;
  color?: string;
  children?: ReactNode;
}): null {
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
  collapsable?: boolean;
  children?: ReactNode;
}): null {
  return null;
}

export function Row(_props: {
  middle?: boolean;
  between?: boolean;
  wrap?: boolean;
  gap?: string;
  children?: ReactNode;
}): null {
  return null;
}

export function Spacer(_props: { y?: string }): null {
  return null;
}

export function AppTopBar(_props: Record<string, unknown>): null {
  return null;
}

export function ContextualTopBar(_props: Record<string, unknown>): null {
  return null;
}

export function BigFooterShell(_props: Record<string, unknown>): null {
  return null;
}

export function TabBarView(_props: Record<string, unknown>): null {
  return null;
}

export function FeedbackBubbleView(_props: Record<string, unknown>): null {
  return null;
}

export function Tabs(_props: Record<string, unknown>): null {
  return null;
}

export function FixedActionBanner(_props: Record<string, unknown>): null {
  return null;
}

export function TextLink(_props: { href?: string; children?: ReactNode }): null {
  return null;
}

export function BoxSkeleton(_props: { height?: number }): null {
  return null;
}

export function SkeletonPanel(_props: {
  accessibilityState?: { busy?: boolean };
  children?: ReactNode;
}): null {
  return null;
}

export function TextSkeleton(_props: { lines?: number }): null {
  return null;
}

/**
 * Voice stand-in: the copied ConsentBannerView and
 * InstallBannerView (memorize #185) read their default
 * action labels from `useVoice()`. The labels below mirror
 * the DS voice defaults' shape so the views can be called
 * directly in the contract test.
 */
// eslint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- the stub must carry the hook's exact name: it stands in for @spudly/ui's useVoice export, which the copied views import by name.
export function useVoice(): {
  consentBannerView: { acceptLabel: string; declineLabel: string };
  installBannerView: { dismissLabel: string };
} {
  return {
    consentBannerView: { acceptLabel: "Accept", declineLabel: "Decline" },
    installBannerView: { dismissLabel: "Dismiss" },
  };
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
  typography: { fontSize: { sm: 14 } },
};
