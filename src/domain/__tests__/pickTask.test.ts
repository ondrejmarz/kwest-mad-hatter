import { describe, expect, it } from 'vitest';

import { PlayerId, TaskId } from '../ids';
import { leavePairTask, pickTaskNow } from '../pickTask';

import { loc, makeActiveTask, makePlayer, makeTask, makeTurnus } from './fixtures';

const OPEN = { currentDayCategories: ['chores'], noPickPenalty: 0 };
const NONE: ReadonlyMap<TaskId, string> = new Map();

describe('pickTaskNow', () => {
  const task = makeTask({ id: TaskId('t1'), categories: [loc('chores')] });

  it('builds the active-task snapshot when the pick is allowed', () => {
    const result = pickTaskNow(makePlayer(), task, makeTurnus(OPEN), NONE);
    expect(result).toEqual({
      ok: true,
      value: {
        taskId: 't1',
        name: task.name,
        description: task.description,
        difficulty: task.difficulty,
        coinReward: task.coinReward,
        partnerIds: [],
        partnerNames: [],
      },
    });
  });

  it('passes the eligibility failure through (task already taken today)', () => {
    const taken = new Map<TaskId, string>([[TaskId('t1'), 'Bob']]);
    const result = pickTaskNow(makePlayer(), task, makeTurnus(OPEN), taken);
    expect(result).toEqual({ ok: false, error: { code: 'TASK_TAKEN_TODAY', byPlayerName: 'Bob' } });
  });

  it('refuses when the day is locked', () => {
    const result = pickTaskNow(makePlayer(), task, makeTurnus({ ...OPEN, dayLocked: true }), NONE);
    expect(result).toEqual({ ok: false, error: { code: 'DAY_LOCKED' } });
  });
});

describe('leavePairTask', () => {
  const pairTask = (partner: string) =>
    makeActiveTask({ taskId: TaskId('p4'), partnerIds: [PlayerId(partner)], partnerNames: ['X'] });
  const adam = makePlayer({ id: PlayerId('adam'), activeTask: pairTask('bara') });
  const bara = makePlayer({ id: PlayerId('bara'), activeTask: pairTask('adam') });

  it('frees the task and the partner who still holds it', () => {
    expect(leavePairTask(adam, bara, makeTurnus())).toEqual({
      ok: true,
      value: { task: adam.activeTask, release: 'bara' },
    });
  });

  it('leaves alone a partner who has moved on, or is missing', () => {
    const moved = makePlayer({ id: PlayerId('bara'), activeTask: makeActiveTask() });
    const idle = makePlayer({ id: PlayerId('bara') });
    for (const partner of [moved, idle, null]) {
      expect(leavePairTask(adam, partner, makeTurnus())).toEqual({
        ok: true,
        value: { task: adam.activeTask, release: null },
      });
    }
  });

  it('refuses a solo task or no task, while switching is off, and while the round is locked', () => {
    for (const player of [makePlayer({ activeTask: makeActiveTask() }), makePlayer()]) {
      expect(leavePairTask(player, null, makeTurnus())).toEqual({
        ok: false,
        error: { code: 'NOT_IN_PAIR' },
      });
    }
    expect(leavePairTask(adam, bara, makeTurnus({ allowTaskSwitch: false }))).toEqual({
      ok: false,
      error: { code: 'TASK_SWITCH_DISABLED' },
    });
    expect(leavePairTask(adam, bara, makeTurnus({ dayLocked: true }))).toEqual({
      ok: false,
      error: { code: 'DAY_LOCKED' },
    });
  });
});
