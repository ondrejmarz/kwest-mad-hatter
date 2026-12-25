import { unique } from '../../lib/arrays';
import { invariant } from '../../lib/invariant';
import { Day, type PlayerId, type TaskId } from '../ids';
import type { LocalizedText, Purchase } from '../types';

import { assignPunishTargets, type PunishWin } from './assignPunishTargets';
import { assignTasks } from './assignTasks';
import { buildClaims } from './buildClaims';
import { buildRoundResults } from './buildRoundResults';
import { liveInput } from './liveInput';
import { resolveAuctions } from './resolveAuctions';
import { settleDay } from './settleDay';
import { sortClaims } from './sortClaims';
import type {
  DroppedReservation,
  LedgerAppend,
  PlayerUpdate,
  PreviewAuction,
  RolloverInput,
  RolloverResult,
  Settlement,
  TaskUpdate,
} from './types';

/**
 * Day evaluation (spec 6) — the one function that decides the game loop:
 * settle -> auction -> rank reservations on the final coins -> assign -> advance -> snapshot.
 * The admin preview screen runs this exact function, so it shows what will happen. It also builds
 * each player's account of the round, while the reservations and bids it explains still exist.
 */
export function resolveRollover(input: RolloverInput): RolloverResult {
  const { turnus, players, tasks, rewards, completedPlayerIds } = input;
  const currentDay = turnus.currentDay;
  const nextDay = Day(currentDay + 1);

  const approved = players.filter((player) => player.status === 'approved');
  const nameById = new Map(approved.map((player) => [player.id, player.name] as const));
  const tasksById = new Map(tasks.map((task) => [task.id, task] as const));
  const rewardsById = new Map(rewards.map((reward) => [reward.id, reward] as const));
  // What an organizer deleted during the round (a task, a character) leaves the reservations and
  // bids here, before anything is decided on them.
  const live = liveInput(
    input.reservations,
    input.rewardBids,
    new Set(nameById.keys()),
    new Set(tasksById.keys()),
  );
  const { reservations, rewardBids } = live;
  const taskGone = live.taskGone.filter((reservation) => reservation.day === nextDay);
  const partnerGone = live.partnerGone.filter(({ reservation }) => reservation.day === nextDay);
  const heldById = new Map(approved.map((player) => [player.id, player.activeTask] as const));
  const nameOf = (playerId: PlayerId): string => {
    const name = nameById.get(playerId);
    invariant(name !== undefined, 'every approved player has a name');
    return name;
  };

  // Step 1 — settle day D.
  const settlements = settleDay(approved, completedPlayerIds, turnus);
  const settledCoins = new Map(
    settlements.map((settlement) => [settlement.playerId, settlement.coins] as const),
  );

  // Step 2 — resolve the reward auctions; winners pay out of their post-settle balance and get a
  // Purchase doc (their owned reward, spec 8). Targets stay empty here — punishment targeting fills
  // them in a later step; the purchase id is deterministic (`${day}_${rewardId}`).
  const auction = resolveAuctions(
    rewards,
    rewardBids,
    settledCoins,
    turnus.maxActiveRewardsPerPlayer,
  );
  const coinsById = auction.coinsAfter;

  // Step 3 — assign reservations for D+1, ranked on the final balances, after the auction: the
  // coins everyone sees once the round is evaluated are the ones that decided a contested task.
  // Only won bids move a balance, and those are public by then, so nothing secret leaks in.
  const claimsBuild = buildClaims(reservations, coinsById, nextDay);
  const { claims } = claimsBuild;
  const dropped: readonly DroppedReservation[] = [
    ...taskGone.map((reservation) => ({ reason: 'taskGone' as const, reservation })),
    ...partnerGone.map((gone) => ({ reason: 'partnerGone' as const, ...gone })),
    ...claimsBuild.dropped,
  ];
  const assignment = assignTasks(sortClaims(claims), tasksById, nameById);
  // A player can win several rewards now, so a winning bid is keyed by (reward, player), not player.
  const bidByRewardPlayer = new Map(
    rewardBids.map((bid) => [`${bid.rewardId}_${bid.playerId}`, bid] as const),
  );
  const winInfo = auction.wins.map((win) => {
    const reward = rewardsById.get(win.rewardId);
    invariant(reward !== undefined, 'a won reward exists in the catalog');
    return { win, reward };
  });
  const punishWins: readonly PunishWin[] = winInfo
    .filter(({ reward }) => reward.form === 'punish_someone')
    .map(({ win, reward }) => {
      const bid = bidByRewardPlayer.get(`${win.rewardId}_${win.playerId}`);
      invariant(bid !== undefined, 'a winner has a bid');
      return {
        rewardId: win.rewardId,
        buyerId: win.playerId,
        amount: win.amount,
        createdAt: bid.createdAt,
        minTargets: reward.minTargets,
        maxTargets: reward.maxTargets,
        picks: bid.targetIds,
      };
    });
  const punishTargets = assignPunishTargets(
    punishWins,
    turnus.maxActivePunishesPerPlayer,
    approved.map((player) => player.id),
    currentDay,
  );
  const purchases: readonly Purchase[] = winInfo.map(({ win, reward }) => {
    const targetIds = punishTargets.get(win.rewardId) ?? [];
    return {
      id: `${currentDay}_${win.rewardId}`,
      day: currentDay,
      buyerId: win.playerId,
      buyerName: nameOf(win.playerId),
      rewardId: win.rewardId,
      rewardName: reward.name,
      description: reward.description,
      price: win.amount,
      form: reward.form,
      targetIds,
      targetNames: targetIds.map((id) => nameOf(id)),
      refunded: false,
    };
  });

  const playerUpdates: readonly PlayerUpdate[] = approved.map((player) => {
    const coins = coinsById.get(player.id);
    invariant(coins !== undefined, 'every approved player was settled');
    const activeTask = assignment.activeTaskById.get(player.id) ?? null;
    return { playerId: player.id, coins, activeTask, needsPick: activeTask === null };
  });

  // Failed tasks are marked used too — you do not get to retry a task you flunked (spec 6).
  const addedByTask = new Map<TaskId, PlayerId[]>();
  for (const settlement of settlements) {
    if (settlement.usedTaskId !== null) {
      const list = addedByTask.get(settlement.usedTaskId) ?? [];
      list.push(settlement.playerId);
      addedByTask.set(settlement.usedTaskId, list);
    }
  }
  // A task an organizer deleted meanwhile has no doc left to mark.
  const taskUpdates: readonly TaskUpdate[] = [...addedByTask].flatMap(([taskId, added]) => {
    const task = tasksById.get(taskId);
    return task === undefined
      ? []
      : [{ taskId, usedByPlayerIds: unique([...task.usedByPlayerIds, ...added]) }];
  });

  // Every reward that drew a bid, sold or not, in the order they were auctioned.
  const auctions: readonly PreviewAuction[] = auction.auctions.map(({ rewardId, winner }) => {
    const reward = rewardsById.get(rewardId);
    invariant(reward !== undefined, 'an auctioned reward exists in the catalog');
    return {
      rewardId,
      rewardName: reward.name,
      winner:
        winner !== null ? { playerName: nameOf(winner.playerId), amount: winner.amount } : null,
    };
  });

  // Coin-history entries (spec 9.1): a task entry for every player who moved coins or attempted a
  // task, then a reward entry for each auction winner (they pay the winning bid). The transaction
  // stamps each with a server `createdAt`; the opening balance is derived at read, never stored.
  const emptyText: LocalizedText = { cs: '', en: '', de: '' };
  // A task deleted while someone held it keeps the name it was taken under.
  const settledTaskName = (settlement: Settlement): LocalizedText => {
    if (settlement.usedTaskId === null) return emptyText;
    const held = heldById.get(settlement.playerId);
    invariant(held != null, 'a settled task was held');
    return tasksById.get(settlement.usedTaskId)?.name ?? held.name;
  };
  const ledger: readonly LedgerAppend[] = [
    ...settlements
      .filter((settlement) => settlement.usedTaskId !== null || settlement.delta !== 0)
      .map((settlement) => {
        return {
          playerId: settlement.playerId,
          entry: {
            kind: 'task' as const,
            day: currentDay,
            delta: settlement.delta,
            taskName: settledTaskName(settlement),
            outcome: settlement.outcome,
          },
        };
      }),
    ...purchases.map((purchase) => ({
      playerId: purchase.buyerId,
      entry: {
        kind: 'reward' as const,
        day: currentDay,
        delta: -purchase.price,
        rewardName: purchase.rewardName,
        form: purchase.form,
      },
    })),
  ];

  const results = buildRoundResults({
    day: currentDay,
    players: approved,
    settlements,
    claimOutcomes: assignment.outcomes,
    dropped,
    reservations: [
      ...reservations.filter((reservation) => reservation.day === nextDay),
      ...taskGone,
    ],
    auctions: auction.auctions,
    purchases,
    tasksById,
    rewardsById,
    coinsAfter: coinsById,
    winLimit: turnus.maxActiveRewardsPerPlayer,
    nameOf,
  });

  // Step 4 — advance the round: tomorrow's categories become today's, tomorrow resets to empty
  // (admins re-pick), and the day unlocks.
  return {
    nextDay,
    turnus: {
      currentDay: nextDay,
      currentDayCategories: turnus.nextDayCategories,
      nextDayCategories: [],
      dayLocked: false,
    },
    playerUpdates,
    taskUpdates,
    purchases,
    ledger,
    results,
    preview: {
      settlements: settlements.map((settlement) => ({
        playerId: settlement.playerId,
        playerName: settlement.playerName,
        delta: settlement.delta,
        outcome: settlement.outcome,
      })),
      auctions,
    },
  };
}
