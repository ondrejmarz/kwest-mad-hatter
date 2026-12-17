import { describe, expect, it } from 'vitest';

import {
  makeActiveTask,
  makePlayer,
  makeReservation,
  makeTask,
  makeTurnus,
} from '../../domain/__tests__/fixtures';
import { PlayerId, TaskId } from '../../domain/ids';

import { taskOptions } from './taskOptions';

const open = makeTurnus({ nextDayCategories: ['chores'], currentDayCategories: ['chores'] });
const me = makePlayer();
const partner = makePlayer({ id: PlayerId('p2'), name: 'Adam' });
const world = {
  myPlayer: me,
  settings: open,
  candidates: [partner],
  reservation: null,
  acceptedInvite: null,
  takenBy: new Map(),
};

describe('taskOptions', () => {
  it('lets a free solo task be taken now and reserved for the next round', () => {
    const options = taskOptions(makeTask(), world);
    expect(options).toMatchObject({
      isPair: false,
      canTake: true,
      canReserve: true,
      reservedHere: false,
      switching: false,
      reason: null,
    });
  });

  it('offers a cancel instead of a reservation for the reserved task', () => {
    const options = taskOptions(makeTask(), { ...world, reservation: makeReservation() });
    expect(options.reservedHere).toBe(true);
    expect(options.canReserve).toBe(false);
    expect(options.cancelsPair).toBe(false);
  });

  it('counts an accepted pair as the reservation, cancelled for both', () => {
    const pair = makeReservation({
      playerId: partner.id,
      invitees: [me.id],
      responses: { [me.id]: 'accepted' },
    });
    const options = taskOptions(makeTask(), { ...world, acceptedInvite: pair });
    expect(options.reservedHere).toBe(true);
    expect(options.cancelsPair).toBe(true);
  });

  it('says why the task cannot be reserved, even when it can be taken now', () => {
    const takeOnly = { ...world, settings: makeTurnus({ currentDayCategories: ['chores'] }) };
    expect(taskOptions(makeTask(), takeOnly)).toMatchObject({
      canTake: true,
      canReserve: false,
      reason: 'tasks.reasonClosed',
    });

    const closed = { ...world, settings: makeTurnus() };
    expect(taskOptions(makeTask(), closed).reason).toBe('tasks.reasonClosed');
    const used = makeTask({ usedByPlayerIds: [me.id] });
    expect(taskOptions(used, world).reason).toBe('tasks.reasonUsed');
    const inactive = makeTask({ active: false });
    expect(taskOptions(inactive, world).reason).toBe('tasks.reasonInactive');
  });

  it('takes a pair only with someone to invite who has not had the task', () => {
    const pairTask = makeTask({ minPlayers: 2, maxPlayers: 2 });
    expect(taskOptions(pairTask, world).canTake).toBe(true);
    const done = { ...partner, activeTask: makeActiveTask() };
    const options = taskOptions(pairTask, { ...world, candidates: [done] });
    expect(options.partnerCandidates).toEqual([]);
    expect(options.canTake).toBe(false);
  });

  it('names the partner a switch would leave behind, and a switch the group forbids', () => {
    const inPair = makePlayer({
      activeTask: makeActiveTask({
        taskId: TaskId('t9'),
        partnerIds: [partner.id],
        partnerNames: ['Adam'],
      }),
    });
    const options = taskOptions(makeTask(), { ...world, myPlayer: inPair });
    expect(options.switching).toBe(true);
    expect(options.leftPartnerName).toBe('Adam');
    const noSwitch = { ...world, myPlayer: inPair, settings: { ...open, allowTaskSwitch: false } };
    expect(taskOptions(makeTask(), noSwitch).switchBlocked).toBe(true);
  });

  it('locks every action while the round is locked', () => {
    expect(
      taskOptions(makeTask(), { ...world, settings: { ...open, dayLocked: true } }).locked,
    ).toBe(true);
  });
});
