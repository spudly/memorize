/** The native shell's tab ids (the TabbedShellPage host contract). */
export type Tab = "verses" | "search" | "review" | "settings";

const TAB_IDS: Tab[] = ["verses", "search", "review", "settings"];

/** Whether a TabbedShellPage tab id names one of this host's tabs. */
export function isTab(value: string): value is Tab {
  return (TAB_IDS as string[]).includes(value);
}
