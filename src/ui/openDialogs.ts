import { useSyncExternalStore } from 'react';

/**
 * How many dialogs are open right now, app-wide. Every open `Dialog` counts itself in, so a dialog
 * that opens on its own (the round results) can wait until the player has closed whatever they are
 * in the middle of, instead of landing on top of it.
 */
let openCount = 0;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Counts one dialog in while it is open; the returned function counts it back out. */
export function trackOpenDialog(): () => void {
  openCount += 1;
  notify();
  return () => {
    openCount -= 1;
    notify();
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOpenDialogCount(): number {
  return useSyncExternalStore(subscribe, () => openCount);
}
