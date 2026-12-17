/** The board: the tab the app opens on and the one back returns to. */
export const HOME_TAB = '/board';

export type TabMove =
  | { readonly kind: 'stay' }
  | { readonly kind: 'back' }
  | { readonly kind: 'push' | 'replace'; readonly overHome: boolean };

/**
 * How moving to a tab changes the history, so back works the way Android expects: the board is home
 * and any other tab sits right above it. Leaving the board pushes the tab, moving among the others
 * replaces it, so back from any of them returns to the board and back from the board leaves the app.
 * Going home from a tab over the board steps back to it instead of stacking a second one. A dialog's
 * history entry (an open dialog that leads to a tab) gives way to the tab. A screen opened from a tab
 * (a player's coins from the players) sits right above it, so that tab steps back to it.
 */
export function planTabMove(
  from: {
    readonly path: string;
    readonly overHome: boolean;
    readonly inDialog: boolean;
    /** The screen this one was opened from, when it was opened in the app. */
    readonly openedFrom?: string | null;
  },
  to: string,
): TabMove {
  if (to === from.path) return { kind: 'stay' };
  if (!from.inDialog && from.openedFrom === to) return { kind: 'back' };
  const atHome = from.path === HOME_TAB;
  const overHome = to !== HOME_TAB && (atHome || from.overHome);
  if (from.inDialog) return { kind: 'replace', overHome };
  if (to === HOME_TAB) {
    return from.overHome ? { kind: 'back' } : { kind: 'replace', overHome: false };
  }
  return atHome ? { kind: 'push', overHome: true } : { kind: 'replace', overHome };
}
