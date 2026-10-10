import { describe, expect, it } from 'vitest';

import { Day, PlayerId, TaskId } from '../ids';
import { partnerLeftNotice, pickWithdrawnNotices, reservationLeftNotices } from '../pairNotice';

import { loc, makeActiveTask, makeReservation } from './fixtures';

const adam = { id: PlayerId('adam'), name: 'Adam' };
const day = Day(3);

describe('reservationLeftNotices', () => {
  const pair = (responses: Readonly<Record<string, 'accepted' | 'declined'>> = {}) =>
    makeReservation({
      playerId: adam.id,
      taskId: TaskId('p1'),
      taskName: loc('P1'),
      minPlayers: 2,
      maxPlayers: 2,
      invitees: [PlayerId('bara')],
      responses,
    });

  it('tells an accepted partner the pair is off and a pending one the invite is', () => {
    expect(reservationLeftNotices(pair({ bara: 'accepted' }), adam, day)).toEqual([
      {
        to: 'bara',
        kind: 'pairCancelled',
        round: 'next',
        fromPlayerId: 'adam',
        fromName: 'Adam',
        taskId: 'p1',
        taskName: loc('P1'),
        day: 3,
      },
    ]);
    expect(reservationLeftNotices(pair(), adam, day).map((notice) => notice.kind)).toEqual([
      'inviteWithdrawn',
    ]);
  });

  it('tells nobody who declined, or whom the new reservation invites to the same task again', () => {
    expect(reservationLeftNotices(pair({ bara: 'declined' }), adam, day)).toEqual([]);
    const again = makeReservation({ taskId: TaskId('p1'), invitees: [PlayerId('bara')] });
    expect(reservationLeftNotices(pair({ bara: 'accepted' }), adam, day, again)).toEqual([]);
    const elsewhere = makeReservation({ taskId: TaskId('p2'), invitees: [PlayerId('bara')] });
    expect(reservationLeftNotices(pair(), adam, day, elsewhere)).toHaveLength(1);
  });

  it('tells the initiator when the partner who accepted leaves, and nobody when a pending one does', () => {
    const bara = { id: PlayerId('bara'), name: 'Bára' };
    expect(reservationLeftNotices(pair({ bara: 'accepted' }), bara, day)).toEqual([
      expect.objectContaining({ to: 'adam', kind: 'pairCancelled', fromName: 'Bára' }),
    ]);
    expect(reservationLeftNotices(pair(), bara, day)).toEqual([]);
  });
});

describe('current-round pair notices', () => {
  it('tells the partner left behind which task they lost', () => {
    const task = makeActiveTask({ taskId: TaskId('p4'), name: loc('P4 Duet') });
    expect(partnerLeftNotice(PlayerId('bara'), adam, task, day)).toEqual({
      to: 'bara',
      kind: 'partnerLeft',
      round: 'current',
      fromPlayerId: 'adam',
      fromName: 'Adam',
      taskId: 'p4',
      taskName: loc('P4 Duet'),
      day: 3,
    });
  });

  it('tells the invitee of a pick its sender withdrew before they answered', () => {
    const pick = {
      playerId: adam.id,
      taskId: TaskId('p4'),
      invitee: PlayerId('bara'),
      accepted: false,
      declined: false,
    };
    expect(pickWithdrawnNotices(pick, adam, loc('P4'), day)).toEqual([
      {
        to: 'bara',
        kind: 'inviteWithdrawn',
        round: 'current',
        fromPlayerId: 'adam',
        fromName: 'Adam',
        taskId: 'p4',
        taskName: loc('P4'),
        day: 3,
      },
    ]);
  });

  it('tells nobody about an answered pick, a solo one, or one someone else removed', () => {
    const pick = {
      playerId: adam.id,
      taskId: TaskId('p4'),
      invitee: PlayerId('bara'),
      accepted: false,
      declined: false,
    };
    const bara = { id: PlayerId('bara'), name: 'Bára' };
    for (const [over, sender] of [
      [{ accepted: true }, adam],
      [{ declined: true }, adam],
      [{ invitee: null }, adam],
      [{}, bara],
    ] as const) {
      expect(pickWithdrawnNotices({ ...pick, ...over }, sender, loc('P4'), day)).toEqual([]);
    }
  });
});
