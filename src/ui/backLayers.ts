import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Lets the system back (Android's back button or gesture, a browser's back) close what sits on top
 * of a screen, a dialog, before it moves away from the screen. Every open layer pushes one history
 * entry at the current address, marked with its id, so back lands on the entry below and closes it.
 * A layer closed in the app takes its own entry back off, unless something has replaced it since
 * (a tab the dialog led to); one that opens over such a left-over entry reuses it.
 */
export interface BackHistory {
  readonly state: unknown;
  pushState(state: unknown, unused: string): void;
  replaceState(state: unknown, unused: string): void;
  back(): void;
}

export interface BackLayers {
  /** Opens a layer that back closes; the returned function closes it from the app. */
  open(close: () => void): () => void;
  /** Whether the current history entry belongs to an open layer. */
  onTop(): boolean;
  /** Reacts to a history move: closes every layer whose entry was left. */
  handlePop(): void;
}

function layerIdOf(state: unknown): number {
  if (state === null || typeof state !== 'object') return 0;
  const id = (state as { backLayer?: unknown }).backLayer;
  return typeof id === 'number' ? id : 0;
}

export function createBackLayers(
  history: BackHistory,
  later: (run: () => void) => void,
): BackLayers {
  const layers: { readonly id: number; readonly close: () => void }[] = [];
  let lastId = 0;
  const isOpen = (id: number) => layers.some((layer) => layer.id === id);

  return {
    open(close) {
      lastId += 1;
      const layer = { id: lastId, close };
      const below = layerIdOf(history.state);
      const base: object =
        history.state !== null && typeof history.state === 'object' ? history.state : {};
      const state = { ...base, backLayer: layer.id };
      if (below !== 0 && !isOpen(below)) history.replaceState(state, '');
      else history.pushState(state, '');
      layers.push(layer);
      return () => {
        const index = layers.indexOf(layer);
        // Already closed by back: its entry is gone.
        if (index === -1) return;
        layers.splice(index, 1);
        // After the current task, so a navigation the closing dialog started has replaced the entry
        // by then and stays put.
        later(() => {
          if (layerIdOf(history.state) === layer.id) history.back();
        });
      };
    },
    onTop: () => isOpen(layerIdOf(history.state)),
    handlePop() {
      const current = layerIdOf(history.state);
      for (let i = layers.length - 1; i >= 0; i -= 1) {
        const layer = layers[i];
        if (layer === undefined || layer.id <= current) break;
        layers.splice(i, 1);
        layer.close();
      }
    },
  };
}

let shared: BackLayers | null = null;

function backLayers(): BackLayers {
  if (shared === null) {
    shared = createBackLayers(window.history, (run) => window.setTimeout(run, 0));
    const layers = shared;
    window.addEventListener('popstate', () => layers.handlePop());
  }
  return shared;
}

/** Whether an open dialog's history entry is the current one. */
export function isBackLayerOnTop(): boolean {
  return shared !== null && shared.onTop();
}

/** While `open`, back calls `onClose` instead of leaving the screen. */
export function useBackLayer(open: boolean, onClose: () => void): void {
  const closeRef = useRef(onClose);
  useLayoutEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => (open ? backLayers().open(() => closeRef.current()) : undefined), [open]);
}
