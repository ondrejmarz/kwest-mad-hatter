import { describe, expect, it, vi } from 'vitest';

import { type BackHistory, createBackLayers } from './backLayers';

/** A history stack that fires the pop handler the way a browser's back does. */
function fakeHistory() {
  const entries: unknown[] = [{ idx: 0 }];
  let index = 0;
  let onPop = () => {};
  const history: BackHistory & { entries: unknown[]; index: () => number } = {
    get state() {
      return entries[index];
    },
    pushState(state) {
      entries.splice(index + 1, entries.length, state);
      index += 1;
    },
    replaceState(state) {
      entries[index] = state;
    },
    back() {
      if (index === 0) return;
      index -= 1;
      onPop();
    },
    entries,
    index: () => index,
  };
  return { history, setOnPop: (run: () => void) => (onPop = run) };
}

function setup() {
  const { history, setOnPop } = fakeHistory();
  const queued: (() => void)[] = [];
  const layers = createBackLayers(history, (run) => queued.push(run));
  setOnPop(() => layers.handlePop());
  const flush = () => {
    for (const run of queued.splice(0)) run();
  };
  return { history, layers, flush };
}

describe('back layers', () => {
  it('closes the open dialog on back and stays on the screen below', () => {
    const { history, layers } = setup();
    const close = vi.fn();
    layers.open(close);
    expect(history.index()).toBe(1);
    expect(layers.onTop()).toBe(true);
    history.back();
    expect(close).toHaveBeenCalledTimes(1);
    expect(history.index()).toBe(0);
    expect(layers.onTop()).toBe(false);
  });

  it('keeps the address state of the page it opens over', () => {
    const { history, layers } = setup();
    layers.open(() => {});
    expect(history.state).toEqual({ idx: 0, backLayer: 1 });
  });

  it('takes its own entry off when closed in the app', () => {
    const { history, layers, flush } = setup();
    const close = vi.fn();
    const closeInApp = layers.open(close);
    closeInApp();
    flush();
    expect(history.index()).toBe(0);
    expect(close).not.toHaveBeenCalled();
  });

  it('closes only the top dialog of two', () => {
    const { history, layers } = setup();
    const lower = vi.fn();
    const upper = vi.fn();
    layers.open(lower);
    layers.open(upper);
    history.back();
    expect(upper).toHaveBeenCalledTimes(1);
    expect(lower).not.toHaveBeenCalled();
    history.back();
    expect(lower).toHaveBeenCalledTimes(1);
  });

  it('leaves an entry a navigation replaced', () => {
    const { history, layers, flush } = setup();
    const closeInApp = layers.open(() => {});
    history.replaceState({ idx: 1 }, '');
    closeInApp();
    flush();
    expect(history.index()).toBe(1);
  });

  it('reuses the entry of a dialog that just closed for the one replacing it', () => {
    const { history, layers, flush } = setup();
    const closeFirst = layers.open(() => {});
    closeFirst();
    const second = vi.fn();
    layers.open(second);
    flush();
    expect(history.index()).toBe(1);
    history.back();
    expect(second).toHaveBeenCalledTimes(1);
    expect(history.index()).toBe(0);
  });

  it('ignores a closing call after back already closed the dialog', () => {
    const { history, layers, flush } = setup();
    const closeInApp = layers.open(() => {});
    history.back();
    closeInApp();
    flush();
    expect(history.index()).toBe(0);
  });
});
