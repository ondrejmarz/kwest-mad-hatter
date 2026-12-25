import { describe, expect, it } from 'vitest';

import type { TaskClaim } from '../../data/schemas/taskClaim';
import { Day, PlayerId, TaskId } from '../../domain/ids';
import type { Reservation, Task } from '../../domain/types';

import { acceptedInviterIds, answerKey, inviteEntries, sortInvites } from './inviteEntries';

const me = PlayerId('adam');
const loc = (cs: string) => ({ cs, en: '', de: '' });

const reservation = (
  playerId: string,
  taskId: string,
  invitees: readonly string[],
  responses: Readonly<Record<string, 'accepted' | 'declined'>> = {},
): Reservation => ({
  playerId: PlayerId(playerId),
  day: Day(3),
  taskId: TaskId(taskId),
  taskName: loc(taskId.toUpperCase()),
  minPlayers: 2,
  maxPlayers: 2,
  invitees: invitees.map((id) => PlayerId(id)),
  responses,
  createdAt: 1,
});

const claim = (over: Partial<TaskClaim> & Pick<TaskClaim, 'taskId' | 'playerId'>): TaskClaim => ({
  id: `2_${over.taskId}`,
  day: Day(2),
  invitee: null,
  accepted: false,
  declined: false,
  ...over,
});

const task = { id: TaskId('p4'), name: loc('P4 Duet') } as Task;

const entries = (over: Partial<Parameters<typeof inviteEntries>[0]> = {}) =>
  inviteEntries({
    myPlayerId: me,
    currentDay: Day(2),
    mine: null,
    received: [],
    claims: [],
    tasksById: new Map([[task.id, task]]),
    ...over,
  });

describe('inviteEntries', () => {
  it('lists the current round picks first, then the sent and the received reservation invites', () => {
    const list = entries({
      mine: reservation('adam', 'p1', ['bara'], { bara: 'declined' }),
      received: [reservation('cyril', 'p2', ['adam'], { adam: 'accepted' })],
      claims: [
        claim({ taskId: TaskId('p4'), playerId: PlayerId('bara'), invitee: me }),
        claim({ taskId: TaskId('p3'), playerId: me, invitee: PlayerId('cyril'), accepted: true }),
      ],
    });
    expect(
      list.map(({ key, role, answer, taskName }) => ({ key, role, answer, taskName })),
    ).toEqual([
      { key: 't:2_p4:bara:adam', role: 'received', answer: undefined, taskName: loc('P4 Duet') },
      { key: 't:2_p3:adam:cyril', role: 'sent', answer: 'accepted', taskName: null },
      { key: 'r:3:p1:adam:bara', role: 'sent', answer: 'declined', taskName: loc('P1') },
      { key: 'r:3:p2:cyril:adam', role: 'received', answer: 'accepted', taskName: loc('P2') },
    ]);
  });

  it('skips solo claims, picks of other players or rounds, and a reservation inviting nobody', () => {
    expect(
      entries({
        mine: reservation('adam', 'g1', []),
        claims: [
          claim({ taskId: TaskId('s1'), playerId: me, accepted: true }),
          claim({ taskId: TaskId('p4'), playerId: PlayerId('bara'), invitee: PlayerId('cyril') }),
          claim({ taskId: TaskId('p3'), playerId: me, invitee: PlayerId('bara'), day: Day(1) }),
        ],
      }),
    ).toEqual([]);
  });

  it('marks a declined pick as declined', () => {
    const [entry] = entries({
      claims: [
        claim({ taskId: TaskId('p4'), playerId: me, invitee: PlayerId('bara'), declined: true }),
      ],
    });
    expect(entry?.answer).toBe('declined');
  });
});

describe('sortInvites and friends', () => {
  const list = entries({
    mine: reservation('adam', 'p1', ['bara'], { bara: 'accepted' }),
    received: [
      reservation('cyril', 'p2', ['adam']),
      reservation('david', 'p3', ['adam'], { adam: 'accepted' }),
      reservation('eva', 'p4', ['adam'], { adam: 'declined' }),
    ],
  });

  it('waits on unanswered received invites and keeps the sent and the accepted ones active', () => {
    const { waiting, active } = sortInvites(list);
    expect(waiting.map((entry) => entry.initiatorId)).toEqual(['cyril']);
    expect(active.map((entry) => entry.initiatorId)).toEqual(['adam', 'david']);
  });

  it('keys only a partner answer to an invite this player sent, with the time it was sent', () => {
    expect(list.map(answerKey)).toEqual(['r:3:p1:adam:bara:1:accepted', null, null, null]);
  });

  it('keys the same pair invited again apart, so its answer shows again', () => {
    const again = entries({
      mine: { ...reservation('adam', 'p1', ['bara'], { bara: 'accepted' }), createdAt: 9 },
    });
    expect(again.map(answerKey)).toEqual(['r:3:p1:adam:bara:9:accepted']);
  });

  it('names who sent the reservation invites this player accepted', () => {
    expect(acceptedInviterIds(list)).toEqual(['david']);
  });
});
