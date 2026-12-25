import { useOutletContext } from 'react-router-dom';

/** What the in-app shell hands its screens through the router outlet. */
export interface ShellContext {
  /** Leaves the group: the tab bar folds away first, then the entry screen takes over. */
  readonly beginLeave: () => void;
  /** The place beside the screen's heading for its own buttons (`HeadingActions`); null until laid out. */
  readonly headingActions: HTMLElement | null;
}

export function useShell(): ShellContext {
  return useOutletContext<ShellContext>();
}
