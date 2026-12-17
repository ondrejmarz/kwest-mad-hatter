import { describe, expect, it } from 'vitest';

import { Day, PlayerId, RewardId, TaskId } from '../ids';
import { resolveRollover } from '../rollover';
import type { RolloverResult } from '../rollover';
import type { RoundResult } from '../roundResult';
import { rankReason } from '../rollover/sortClaims';
import type { Player, Reservation, Reward, RewardBid, Task, TurnusSettings } from '../types';

import {
  loc,
  makeActiveTask,
  makePlayer,
  makeReservation,
  makeReward,
  makeRewardBid,
  makeTask,
  makeTurnus,
} from './fixtures';

interface RunInput {
  readonly turnus?: Partial<TurnusSettings>;
  readonly players?: readonly Player[];
  readonly tasks?: readonly Task[];
  readonly reservations?: readonly Reservation[];
  readonly rewards?: readonly Reward[];
  readonly rewardBids?: readonly RewardBid[];
  readonly completed?: readonly PlayerId[];
}

function run(input: RunInput): RolloverResult {
  return resolveRollover({
    turnus: makeTurnus({ noPickPenalty: 0, ...input.turnus }),
    players: input.players ?? [],
    tasks: input.tasks ?? [],
    reservations: input.reservations ?? [],
    rewards: input.rewards ?? [],
    rewardBids: input.rewardBids ?? [],
    completedPlayerIds: new Set(input.completed ?? []),
  });
}

/** One player's round result; throws (test-only) if it is missing. */
function resultOf(result: RolloverResult, id: string): RoundResult {
  const found = result.results.find((r) => r.playerId === id);
  if (!found) throw new Error(`no round result for ${id}`);
  return found;
}

const player = (id: string, name: string, coins: number, over: Partial<Player> = {}): Player =>
  makePlayer({ id: PlayerId(id), name, coins, ...over });

describe('round results — the settled task and the balances', () => {
  it('spells out each outcome with the coins before and after', () => {
    const result = run({
      turnus: {
        currentDay: Day(4),
        failPenalty: 75,
        noPickPenalty: 30,
        allowNegativeBalance: false,
      },
      players: [
        player('a', 'Adam', 100, {
          activeTask: makeActiveTask({
            taskId: TaskId('t1'),
            name: loc('Old name'),
            coinReward: 150,
            partnerIds: [PlayerId('b')],
            partnerNames: ['Bára'],
          }),
        }),
        player('b', 'Bára', 20, { activeTask: makeActiveTask({ taskId: TaskId('t2') }) }),
        player('c', 'Cyril', 50),
      ],
      tasks: [
        makeTask({ id: TaskId('t1'), name: loc('Dřepy') }),
        makeTask({ id: TaskId('t2'), name: loc('Plank') }),
      ],
      completed: [PlayerId('a')],
    });

    // The catalog name, the same the coin history records, not the snapshot on the player.
    expect(resultOf(result, 'a')).toEqual({
      playerId: 'a',
      day: 4,
      coinsBefore: 100,
      coinsAfterSettlement: 250,
      coinsAfter: 250,
      task: {
        outcome: 'completed',
        taskName: loc('Dřepy'),
        partnerNames: ['Bára'],
        delta: 150,
        nominal: 150,
      },
      reservation: null,
      lapsedInvites: [],
      bids: [],
      targetedBy: [],
    });
    // The floor keeps the balance at zero: the penalty was 75, only 20 moved.
    expect(resultOf(result, 'b').task).toEqual({
      outcome: 'failed',
      taskName: loc('Plank'),
      partnerNames: [],
      delta: -20,
      nominal: -75,
    });
    expect(resultOf(result, 'b').coinsAfterSettlement).toBe(0);
    expect(resultOf(result, 'c').task).toEqual({
      outcome: 'no_task',
      taskName: null,
      partnerNames: [],
      delta: -30,
      nominal: -30,
    });
  });

  it('writes a result for every approved player only', () => {
    const result = run({
      players: [player('a', 'Adam', 10), player('p', 'Pending', 0, { status: 'pending' })],
    });
    expect(result.results.map((r) => r.playerId)).toEqual(['a']);
  });
});

describe('round results — the reservation for the next round', () => {
  const solo = (id: string): Task => makeTask({ id: TaskId(id), name: loc(id.toUpperCase()) });
  const pairTask = makeTask({
    id: TaskId('p1'),
    name: loc('Tichá dohoda'),
    minPlayers: 2,
    maxPlayers: 2,
  });
  const reserve = (playerId: string, taskId: string, over: Partial<Reservation> = {}) =>
    makeReservation({
      playerId: PlayerId(playerId),
      taskId: TaskId(taskId),
      taskName: loc(taskId.toUpperCase()),
      createdAt: 100,
      ...over,
    });
  const pair = (
    initiator: string,
    invitee: string,
    responses: Record<string, 'accepted' | 'declined'>,
    over: Partial<Reservation> = {},
  ) =>
    reserve(initiator, 'p1', {
      taskName: loc('Tichá dohoda'),
      minPlayers: 2,
      maxPlayers: 2,
      invitees: [PlayerId(invitee)],
      responses,
      ...over,
    });

  it('tells the winner how many wanted the task, and each loser who won and why', () => {
    const result = run({
      players: [
        player('a', 'Adam', 10),
        player('b', 'Bára', 20),
        player('c', 'Cyril', 30),
        player('d', 'David', 40),
      ],
      tasks: [solo('t1'), solo('t2')],
      reservations: [
        reserve('a', 't1'),
        reserve('b', 't1'),
        reserve('c', 't1'),
        reserve('d', 't2'),
      ],
    });

    expect(resultOf(result, 'a').reservation).toEqual({
      outcome: 'won',
      taskName: loc('T1'),
      partnerNames: [],
      rivals: 2,
    });
    expect(resultOf(result, 'b').reservation).toEqual({
      outcome: 'lost',
      taskName: loc('T1'),
      partnerNames: [],
      winnerNames: ['Adam'],
      winnerBalance: 10,
      balance: 20,
      rankReason: 'poorer',
    });
    expect(resultOf(result, 'c').reservation).toMatchObject({ outcome: 'lost', balance: 30 });
    expect(resultOf(result, 'd').reservation).toMatchObject({ outcome: 'won', rivals: 0 });
  });

  it('ranks on the final balance, after the settlement and the auction, and says so', () => {
    const result = run({
      turnus: { failPenalty: 80 },
      players: [
        player('a', 'Adam', 100, { activeTask: makeActiveTask({ taskId: TaskId('x') }) }),
        player('b', 'Bára', 50),
        player('c', 'Cyril', 90),
      ],
      tasks: [solo('x'), solo('t1')],
      reservations: [reserve('a', 't1'), reserve('b', 't1'), reserve('c', 't1')],
      rewards: [makeReward({ id: RewardId('r1'), price: 10 })],
      rewardBids: [
        makeRewardBid({ playerId: PlayerId('c'), rewardId: RewardId('r1'), amount: 80 }),
      ],
    });
    // Adam fails (100 -> 20), Cyril pays 80 for a reward (90 -> 10): Cyril ends poorest and wins.
    expect(resultOf(result, 'a').reservation).toMatchObject({
      outcome: 'lost',
      winnerNames: ['Cyril'],
      winnerBalance: 10,
      balance: 20,
      rankReason: 'poorer',
    });
    expect(resultOf(result, 'b').reservation).toMatchObject({ outcome: 'lost', balance: 50 });
  });

  it('names an accepted pair on both sides, and the winning pair to the losers', () => {
    const result = run({
      players: [
        player('a', 'Adam', 40),
        player('b', 'Bára', 60),
        player('c', 'Cyril', 70),
        player('d', 'David', 70),
      ],
      tasks: [pairTask],
      reservations: [pair('a', 'b', { b: 'accepted' }), pair('c', 'd', { d: 'accepted' })],
    });
    expect(resultOf(result, 'a').reservation).toEqual({
      outcome: 'won',
      taskName: loc('Tichá dohoda'),
      partnerNames: ['Bára'],
      rivals: 1,
    });
    expect(resultOf(result, 'b').reservation).toMatchObject({
      outcome: 'won',
      partnerNames: ['Adam'],
    });
    // The pair ranks on its poorer member.
    expect(resultOf(result, 'd').reservation).toEqual({
      outcome: 'lost',
      taskName: loc('Tichá dohoda'),
      partnerNames: ['Cyril'],
      winnerNames: ['Adam', 'Bára'],
      winnerBalance: 40,
      balance: 70,
      rankReason: 'poorer',
    });
  });

  it('lapses an unanswered pair for its initiator and reports the invite to the invitee', () => {
    const result = run({
      players: [player('a', 'Adam', 50), player('b', 'Bára', 50)],
      tasks: [pairTask],
      reservations: [pair('a', 'b', {})],
    });
    expect(resultOf(result, 'a').reservation).toEqual({
      outcome: 'pairUnanswered',
      taskName: loc('Tichá dohoda'),
      partnerNames: ['Bára'],
    });
    expect(resultOf(result, 'b').reservation).toBeNull();
    expect(resultOf(result, 'b').lapsedInvites).toEqual([
      { fromName: 'Adam', taskName: loc('Tichá dohoda') },
    ]);
  });

  it('lapses a declined pair as declined and never reports an answered invite', () => {
    const result = run({
      players: [player('a', 'Adam', 50), player('b', 'Bára', 50)],
      tasks: [pairTask],
      reservations: [pair('a', 'b', { b: 'declined' })],
    });
    expect(resultOf(result, 'a').reservation).toEqual({
      outcome: 'pairDeclined',
      taskName: loc('Tichá dohoda'),
      partnerNames: ['Bára'],
    });
    expect(resultOf(result, 'b').lapsedInvites).toEqual([]);
  });

  it('reports every invite a player let lapse, but only for the next round', () => {
    const result = run({
      players: [player('a', 'Adam', 50), player('b', 'Bára', 50), player('c', 'Cyril', 50)],
      tasks: [pairTask, makeTask({ id: TaskId('p2'), minPlayers: 2, maxPlayers: 2 })],
      reservations: [
        pair('a', 'c', {}),
        pair('b', 'c', {}, { taskId: TaskId('p2'), taskName: loc('Zrcadlo') }),
        pair('b', 'a', {}, { day: Day(7) }),
      ],
    });
    expect(resultOf(result, 'c').lapsedInvites).toEqual([
      { fromName: 'Adam', taskName: loc('Tichá dohoda') },
      { fromName: 'Bára', taskName: loc('Zrcadlo') },
    ]);
    expect(resultOf(result, 'a').lapsedInvites).toEqual([]);
  });

  describe('a group', () => {
    const groupTask = makeTask({
      id: TaskId('g1'),
      name: loc('Stavba'),
      minPlayers: 2,
      maxPlayers: 3,
    });
    const reserveGroup = (playerId: string, createdAt = 100): Reservation =>
      reserve(playerId, 'g1', { taskName: loc('Stavba'), minPlayers: 2, maxPlayers: 3, createdAt });

    it('below its lower bound tells every reserver how many came of how many needed', () => {
      const result = run({
        players: [player('a', 'Adam', 50)],
        tasks: [groupTask],
        reservations: [reserveGroup('a')],
      });
      expect(resultOf(result, 'a').reservation).toEqual({
        outcome: 'groupTooSmall',
        taskName: loc('Stavba'),
        count: 1,
        min: 2,
      });
    });

    it('over its seats tells the dropped reservers why the seated ones came first', () => {
      const result = run({
        players: [
          player('a', 'Adam', 80),
          player('b', 'Bára', 20),
          player('c', 'Cyril', 50),
          player('d', 'David', 10),
          player('e', 'Eva', 50),
        ],
        tasks: [groupTask],
        reservations: [
          reserveGroup('a'),
          reserveGroup('b'),
          reserveGroup('c', 100),
          reserveGroup('d'),
          reserveGroup('e', 200),
        ],
      });
      // Seats go to David (10), Bára (20) and Cyril (50, the earlier of the two 50s).
      expect(resultOf(result, 'a').reservation).toEqual({
        outcome: 'groupFull',
        taskName: loc('Stavba'),
        max: 3,
        balance: 80,
        rankReason: 'poorer',
      });
      expect(resultOf(result, 'e').reservation).toMatchObject({
        outcome: 'groupFull',
        balance: 50,
        rankReason: 'earlier',
      });
      expect(resultOf(result, 'c').reservation).toEqual({
        outcome: 'won',
        taskName: loc('Stavba'),
        partnerNames: ['David', 'Bára'],
        rivals: 0,
      });
    });
  });

  describe('a player caught in two claims by a race', () => {
    // Adam reserved S for himself and is also the accepted partner on Bára's pair P, which loses
    // to Cyril's poorer pair. The task he is handed decides his account.
    const tasks = [solo('s'), pairTask];
    const players = [
      player('a', 'Adam', 50),
      player('b', 'Bára', 90),
      player('c', 'Cyril', 10),
      player('d', 'David', 10),
    ];
    const reservations = (pairCreatedAt: number): Reservation[] => [
      reserve('a', 's', { createdAt: 100 }),
      pair('b', 'a', { a: 'accepted' }, { createdAt: pairCreatedAt }),
      pair('c', 'd', { d: 'accepted' }, { createdAt: 300 }),
    ];

    it('keeps the won task when the lost claim comes after it', () => {
      const result = run({ players, tasks, reservations: reservations(200) });
      expect(resultOf(result, 'a').reservation).toMatchObject({
        outcome: 'won',
        taskName: loc('S'),
      });
      expect(resultOf(result, 'b').reservation).toMatchObject({
        outcome: 'lost',
        partnerNames: ['Adam'],
        winnerNames: ['Cyril', 'David'],
        rankReason: 'poorer',
      });
    });

    it('lets a later win replace a loss met first', () => {
      const result = run({ players, tasks, reservations: reservations(50) });
      expect(resultOf(result, 'a').reservation).toMatchObject({
        outcome: 'won',
        taskName: loc('S'),
      });
    });
  });
});

describe('round results — the bids', () => {
  const reward = (id: string, over: Partial<Reward> = {}): Reward =>
    makeReward({
      id: RewardId(id),
      name: loc(id.toUpperCase()),
      description: loc(`About ${id}`),
      price: 10,
      ...over,
    });
  const bid = (playerId: string, rewardId: string, amount: number, over: Partial<RewardBid> = {}) =>
    makeRewardBid({
      playerId: PlayerId(playerId),
      rewardId: RewardId(rewardId),
      amount,
      ...over,
    });

  it('tells the winner the price and the losers who won and for how much', () => {
    const result = run({
      players: [player('a', 'Adam', 100), player('b', 'Bára', 100)],
      rewards: [reward('r1')],
      rewardBids: [bid('a', 'r1', 60), bid('b', 'r1', 40)],
    });
    expect(resultOf(result, 'a').bids).toEqual([
      {
        outcome: 'won',
        rewardName: loc('R1'),
        description: loc('About r1'),
        form: 'reward',
        amount: 60,
        targetNames: [],
        droppedTargetNames: [],
      },
    ]);
    expect(resultOf(result, 'a').coinsAfter).toBe(40);
    expect(resultOf(result, 'b').bids).toEqual([
      {
        outcome: 'outbid',
        rewardName: loc('R1'),
        amount: 40,
        winnerName: 'Adam',
        winningAmount: 60,
      },
    ]);
  });

  it('shows the same amount to the later of two equal bids', () => {
    const result = run({
      players: [player('a', 'Adam', 100), player('b', 'Bára', 100)],
      rewards: [reward('r1')],
      rewardBids: [bid('b', 'r1', 40, { createdAt: 200 }), bid('a', 'r1', 40, { createdAt: 100 })],
    });
    expect(resultOf(result, 'b').bids).toEqual([
      {
        outcome: 'outbid',
        rewardName: loc('R1'),
        amount: 40,
        winnerName: 'Adam',
        winningAmount: 40,
      },
    ]);
  });

  it('gives an unpayable bid the balance it was checked against', () => {
    const result = run({
      players: [
        player('a', 'Adam', 360, { activeTask: makeActiveTask({ taskId: TaskId('t1') }) }),
        player('b', 'Bára', 280, {
          activeTask: makeActiveTask({ taskId: TaskId('t2'), coinReward: 100 }),
        }),
      ],
      tasks: [makeTask({ id: TaskId('t1') }), makeTask({ id: TaskId('t2') })],
      completed: [PlayerId('b')],
      rewards: [reward('r3')],
      rewardBids: [bid('b', 'r3', 500), bid('a', 'r3', 80)],
    });
    expect(resultOf(result, 'b').bids).toEqual([
      {
        outcome: 'unaffordable',
        rewardName: loc('R3'),
        amount: 500,
        balance: 380,
        winnerName: 'Adam',
        winningAmount: 80,
      },
    ]);
  });

  it('says nobody won when nobody could pay', () => {
    const result = run({
      players: [player('a', 'Adam', 20)],
      rewards: [reward('r1')],
      rewardBids: [bid('a', 'r1', 90)],
    });
    expect(resultOf(result, 'a').bids).toEqual([
      {
        outcome: 'unaffordable',
        rewardName: loc('R1'),
        amount: 90,
        balance: 20,
        winnerName: null,
        winningAmount: null,
      },
    ]);
  });

  it('skips a bid over the evening win limit and lists the bids in auction order', () => {
    const result = run({
      turnus: { maxActiveRewardsPerPlayer: 1 },
      players: [player('a', 'Adam', 300), player('b', 'Bára', 100)],
      rewards: [reward('r1'), reward('r2'), reward('r3')],
      rewardBids: [bid('a', 'r3', 50), bid('a', 'r1', 90), bid('a', 'r2', 90), bid('b', 'r2', 20)],
    });
    expect(resultOf(result, 'a').bids.map((b) => b.outcome)).toEqual(['won', 'limit', 'limit']);
    expect(resultOf(result, 'a').bids[1]).toEqual({
      outcome: 'limit',
      rewardName: loc('R2'),
      amount: 90,
      limit: 1,
      winnerName: 'Bára',
      winningAmount: 20,
    });
    expect(resultOf(result, 'a').bids[2]).toMatchObject({ winnerName: null, winningAmount: null });
  });

  it('tells a punishment winner whom it lands on and which picks the cap ruled out', () => {
    const punish = { form: 'punish_someone', minTargets: 1, maxTargets: 1 } as const;
    const result = run({
      turnus: { maxActivePunishesPerPlayer: 1 },
      players: [player('a', 'Adam', 200), player('b', 'Bára', 200), player('c', 'Cyril', 200)],
      rewards: [reward('r1', punish), reward('r2', punish)],
      rewardBids: [
        bid('b', 'r1', 100, { targetIds: [PlayerId('c')] }),
        bid('a', 'r2', 90, { targetIds: [PlayerId('c')] }),
      ],
    });
    // Bára's higher bid claims Cyril; Adam's pick is full, so the free Bára takes his punishment.
    expect(resultOf(result, 'a').bids).toEqual([
      {
        outcome: 'won',
        rewardName: loc('R2'),
        description: loc('About r2'),
        form: 'punish_someone',
        amount: 90,
        targetNames: ['Bára'],
        droppedTargetNames: ['Cyril'],
      },
    ]);
    expect(resultOf(result, 'b').bids[0]).toMatchObject({
      targetNames: ['Cyril'],
      droppedTargetNames: [],
    });
  });
});

describe('round results — the punishments that land on a player', () => {
  it('lists a punishment aimed at the player and one aimed at everyone but its buyer', () => {
    const result = run({
      players: [
        player('a', 'Adam', 200),
        player('b', 'Bára', 200),
        player('c', 'Cyril', 200),
        player('d', 'David', 200),
      ],
      rewards: [
        makeReward({
          id: RewardId('r4'),
          name: loc('Úklid'),
          description: loc('Uklidí chatku.'),
          form: 'punish_someone',
          minTargets: 1,
          maxTargets: 1,
        }),
        makeReward({ id: RewardId('r5'), name: loc('Rozcvička'), form: 'punish_all' }),
        makeReward({ id: RewardId('r1'), name: loc('Dezert'), form: 'reward' }),
      ],
      rewardBids: [
        makeRewardBid({
          playerId: PlayerId('b'),
          rewardId: RewardId('r4'),
          amount: 100,
          targetIds: [PlayerId('a')],
        }),
        makeRewardBid({ playerId: PlayerId('a'), rewardId: RewardId('r5'), amount: 150 }),
        makeRewardBid({ playerId: PlayerId('c'), rewardId: RewardId('r1'), amount: 50 }),
      ],
    });

    expect(resultOf(result, 'a').targetedBy).toEqual([
      {
        form: 'punish_someone',
        rewardName: loc('Úklid'),
        description: loc('Uklidí chatku.'),
        buyerName: 'Bára',
      },
    ]);
    expect(resultOf(result, 'c').targetedBy).toEqual([
      { form: 'punish_all', rewardName: loc('Rozcvička'), description: loc(''), buyerName: 'Adam' },
    ]);
    expect(resultOf(result, 'b').targetedBy.map((t) => t.form)).toEqual(['punish_all']);
  });
});

describe('rankReason', () => {
  const at = (balance: number, createdAt: number, key: string) => ({ balance, createdAt, key });

  it('names fewer coins first', () => {
    expect(rankReason(at(10, 900, 'z'), at(20, 100, 'a'))).toBe('poorer');
  });

  it('then the earlier reservation', () => {
    expect(rankReason(at(10, 100, 'z'), at(10, 200, 'a'))).toBe('earlier');
  });

  it('and otherwise the fixed order of a full tie', () => {
    expect(rankReason(at(10, 100, 'a'), at(10, 100, 'b'))).toBe('order');
  });
});
