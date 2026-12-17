import { useSyncExternalStore } from 'react';

/**
 * The dialogs open right now, app-wide, in the order they opened. Every open `Dialog` counts itself
 * in, so a dialog that opens on its own (the round results) can wait until the player has closed
 * whatever they are in the middle of, instead of landing on top of it, and a dialog opened over
 * another one knows it is the one on top.
 */
const open: object[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Counts a dialog in while it is open; the returned function counts it back out. */
export function trackOpenDialog(dialog: object): () => void {
  open.push(dialog);
  notify();
  return () => {
    const index = open.indexOf(dialog);
    if (index !== -1) open.splice(index, 1);
    notify();
  };
}

/** Whether this dialog is the last one opened, the one a key press belongs to. */
export function isTopDialog(dialog: object): boolean {
  return open[open.length - 1] === dialog;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOpenDialogCount(): number {
  return useSyncExternalStore(subscribe, () => open.length);
}
