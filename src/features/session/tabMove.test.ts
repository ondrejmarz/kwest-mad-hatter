import { describe, expect, it } from 'vitest';

import { planTabMove } from './tabMove';

const at = (path: string, overHome = false, inDialog = false) => ({ path, overHome, inDialog });

describe('planTabMove', () => {
  it('pushes a tab over the board', () => {
    expect(planTabMove(at('/board'), '/tasks')).toEqual({ kind: 'push', overHome: true });
  });

  it('replaces one tab over the board with another', () => {
    expect(planTabMove(at('/tasks', true), '/players')).toEqual({
      kind: 'replace',
      overHome: true,
    });
  });

  it('steps back to the board it sits on', () => {
    expect(planTabMove(at('/players', true), '/board')).toEqual({ kind: 'back' });
  });

  it('replaces a page with no board below it', () => {
    expect(planTabMove(at('/rules'), '/board')).toEqual({ kind: 'replace', overHome: false });
    expect(planTabMove(at('/rules'), '/tasks')).toEqual({ kind: 'replace', overHome: false });
  });

  it('steps back from a screen to the tab it was opened from', () => {
    const coins = { path: '/players/p1/coins', overHome: false, inDialog: false };
    expect(planTabMove({ ...coins, openedFrom: '/players' }, '/players')).toEqual({ kind: 'back' });
    expect(planTabMove({ ...coins, openedFrom: '/players' }, '/tasks')).toEqual({
      kind: 'replace',
      overHome: false,
    });
    expect(planTabMove({ ...coins, openedFrom: null }, '/players')).toEqual({
      kind: 'replace',
      overHome: false,
    });
  });

  it('stays on the current tab', () => {
    expect(planTabMove(at('/tasks', true), '/tasks')).toEqual({ kind: 'stay' });
  });

  it('lets a dialog entry give way to the tab it leads to', () => {
    expect(planTabMove(at('/board', false, true), '/tasks')).toEqual({
      kind: 'replace',
      overHome: true,
    });
    expect(planTabMove(at('/profile', true, true), '/players')).toEqual({
      kind: 'replace',
      overHome: true,
    });
  });
});
