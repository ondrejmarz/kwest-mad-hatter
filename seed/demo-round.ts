import { randomInt } from 'node:crypto';

import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  type Firestore,
  getDocs,
  setDoc,
  Timestamp,
} from 'firebase/firestore';

import { buildSeedDocuments, FAIL_PENALTY, type SeedDocument } from './documents.ts';

/**
 * Fills the emulator's demo group with a game in progress, so the board, the players list and the
 * profile have something to show: round 3 is running, two evaluations lie behind it (rewards,
 * punishments, coin history, round results), the next round has secret reservations and bids, the
 * board has three polls, and players' proposals wait on the organizer. Only turnus `demo` is touched. Every run rebuilds its game state from
 * scratch, but a device that already claimed a character keeps it.
 *
 * Needs the emulator (`npm run dev`), then `npm run seed:round`. Claim Jana with PIN 0000.
 */
const PROJECT_ID = 'demo-tabor';
const HOST = '127.0.0.1';
const PORT = 8080;
const T = 'demo';

const HOUR = 60 * 60 * 1000;
const NO_PICK_PENALTY = 100;
const PIN = '0000';
// Opens every pair task for a round (`TYPE_KEYS` in src/lib/group.ts).
const PAIR_TYPE_KEY = '@type:pair';
const GROUP_TASK_ID = 'task-12';

// The evaluations of rounds 1 and 2, in hours before the run.
const EVENING_HOURS_AGO = { 1: 38, 2: 14 } as const;

interface Loc {
  cs: string;
  en: string;
  de: string;
}

const loc = (cs: string): Loc => ({ cs, en: '', de: '' });

type RewardForm = 'reward' | 'punish_someone' | 'punish_all';
type Outcome = 'completed' | 'failed' | 'no_task';

interface CatalogTask {
  name: Loc;
  description: Loc;
  categories: Loc[];
  difficulty: number;
  minPlayers: number;
  maxPlayers: number;
  coinReward: number;
}

interface CatalogReward {
  name: Loc;
  description: Loc;
  price: number;
  form: RewardForm;
}

const PLAYERS = [
  'Jana',
  'Kuba',
  'Míša',
  'Tom',
  'Eliška',
  'Adam',
  'Bára',
  'Vojta',
  'Terka',
  'Matěj',
  'Lucka',
] as const;
type Name = (typeof PLAYERS)[number];

// Waits for an organizer's approval, so it has no game state yet.
const PENDING_PLAYER = 'Šimon';

const playerId = (name: Name): string => `player-${PLAYERS.indexOf(name)}`;
const playerIds = (names: readonly Name[]): string[] => names.map(playerId);

interface Held {
  readonly task: string;
  readonly done: boolean;
}

// Each player's task in rounds 1 and 2 and whether they did it; null means they never took one.
// The members of a pair hold the same task.
const ROUNDS: Record<Name, readonly [Held | null, Held | null]> = {
  Jana: [
    { task: 'task-0', done: true },
    { task: 'task-8', done: true },
  ],
  Kuba: [
    { task: 'task-2', done: true },
    { task: 'task-9', done: true },
  ],
  Míša: [
    { task: 'task-4', done: true },
    { task: 'task-7', done: true },
  ],
  Tom: [
    { task: 'task-6', done: true },
    { task: 'task-7', done: true },
  ],
  Eliška: [
    { task: 'task-5', done: true },
    { task: 'task-3', done: true },
  ],
  Adam: [{ task: 'task-5', done: true }, null],
  Bára: [
    { task: 'task-9', done: true },
    { task: 'task-10', done: true },
  ],
  Vojta: [
    { task: 'task-3', done: true },
    { task: 'task-1', done: true },
  ],
  Terka: [
    { task: 'task-11', done: true },
    { task: 'task-10', done: true },
  ],
  Matěj: [
    { task: 'task-7', done: true },
    { task: 'task-1', done: true },
  ],
  Lucka: [
    { task: 'task-7', done: true },
    { task: 'task-4', done: false },
  ],
};

interface Adjust {
  readonly name: Name;
  readonly day: number;
  readonly delta: number;
  readonly note: string;
  readonly hoursAgo: number;
}

// Organizer bonuses: the team that won the first night's game, and Jana for helping out today.
const ADJUSTS: readonly Adjust[] = [
  ...(['Míša', 'Tom', 'Vojta', 'Matěj'] as const).map((name) => ({
    name,
    day: 1,
    delta: 300,
    note: 'Vítězství v noční hře',
    hoursAgo: 41,
  })),
  { name: 'Jana', day: 3, delta: 50, note: 'Za úklid jídelny', hoursAgo: 3 },
];

interface Win {
  readonly reward: string;
  readonly buyer: Name;
  readonly price: number;
  readonly targets?: readonly Name[];
}

// What the second evening's auction sold. Tom won two rewards, the daily limit.
const PURCHASES: readonly Win[] = [
  { reward: 'reward-0', buyer: 'Tom', price: 175 },
  { reward: 'reward-1', buyer: 'Tom', price: 130 },
  { reward: 'reward-2', buyer: 'Míša', price: 310, targets: ['Jana'] },
  { reward: 'reward-4', buyer: 'Eliška', price: 210, targets: ['Kuba'] },
  { reward: 'reward-6', buyer: 'Matěj', price: 450 },
];

interface LostBid {
  readonly name: Name;
  readonly reward: string;
  readonly amount: number;
  readonly outcome: 'outbid' | 'unaffordable';
}

// The bids that lost that evening. Adam bid the most for Rozesazování but had only 20 coins left.
const LOST_BIDS: readonly LostBid[] = [
  { name: 'Jana', reward: 'reward-0', amount: 150, outcome: 'outbid' },
  { name: 'Kuba', reward: 'reward-1', amount: 120, outcome: 'outbid' },
  { name: 'Adam', reward: 'reward-2', amount: 350, outcome: 'unaffordable' },
];

// The group task's members, poorest first: the order evaluation seats them in.
const GROUP: readonly Name[] = ['Adam', 'Eliška', 'Vojta'];

// Lucka invited Matěj to a pair for round 3 and he never answered, so it lapsed.
const UNANSWERED = { from: 'Lucka', to: 'Matěj', task: 'task-5' } as const;

// Lucka invited Jana to a pair for round 4, then withdrew it; Jana finds a notice about it.
const WITHDRAWN = { from: 'Lucka', to: 'Jana', task: 'task-10', hoursAgo: 8 } as const;

interface RoundTask {
  readonly task: string;
  readonly members: readonly Name[];
  // Set for a task taken during the round, which leaves a claim marker; the others were won at
  // the last evaluation.
  readonly pickedHoursAgo?: number;
}

// The running round. Matěj and Lucka have no task yet.
const CURRENT_TASKS: readonly RoundTask[] = [
  { task: 'task-3', members: ['Jana'] },
  { task: GROUP_TASK_ID, members: GROUP },
  { task: 'task-0', members: ['Kuba'], pickedHoursAgo: 12 },
  { task: 'task-1', members: ['Míša', 'Tom'], pickedHoursAgo: 11 },
  { task: 'task-11', members: ['Bára'], pickedHoursAgo: 10 },
  { task: 'task-2', members: ['Terka'], pickedHoursAgo: 9 },
];

interface NextReservation {
  readonly by: Name;
  readonly task: string;
  readonly invitee?: Name;
  readonly accepted?: boolean;
  readonly hoursAgo: number;
}

// Reservations for round 4. Kuba's invite still waits for Jana's answer.
const RESERVATIONS: readonly NextReservation[] = [
  { by: 'Eliška', task: 'task-10', invitee: 'Adam', accepted: true, hoursAgo: 6 },
  { by: 'Kuba', task: 'task-10', invitee: 'Jana', hoursAgo: 5 },
  { by: 'Matěj', task: 'task-4', hoursAgo: 4 },
  { by: 'Vojta', task: 'task-4', hoursAgo: 2 },
];

interface Bid {
  readonly by: Name;
  readonly reward: string;
  readonly amount: number;
  readonly targets?: readonly Name[];
  readonly hoursAgo: number;
}

// Sealed bids for tonight's auction.
const BIDS: readonly Bid[] = [
  { by: 'Kuba', reward: 'reward-1', amount: 120, hoursAgo: 7 },
  { by: 'Míša', reward: 'reward-0', amount: 170, hoursAgo: 6 },
  { by: 'Jana', reward: 'reward-0', amount: 160, hoursAgo: 4 },
  { by: 'Vojta', reward: 'reward-3', amount: 260, targets: ['Jana'], hoursAgo: 2 },
];

interface PollSeed {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly options: readonly string[];
  readonly multiple: boolean;
  readonly anonymous: boolean;
  readonly createdHoursAgo: number;
  readonly deadlineHoursAhead: number | null;
  readonly closedHoursAgo: number | null;
  // The option positions each character voted for.
  readonly votes: Partial<Record<Name, readonly number[]>>;
}

const POLLS: readonly PollSeed[] = [
  {
    id: 'vylet',
    title: 'Kam vyrazíme ve čtvrtek na výlet?',
    description: 'Celodenní výlet, svačinu si bereme s sebou.',
    options: ['Na zříceninu hradu', 'K rybníku koupat se', 'Do lanového centra'],
    multiple: false,
    anonymous: false,
    createdHoursAgo: 20,
    deadlineHoursAhead: null,
    closedHoursAgo: null,
    votes: { Jana: [1], Kuba: [0], Míša: [2], Tom: [1], Bára: [1], Vojta: [2], Terka: [0] },
  },
  {
    id: 'vecere',
    title: 'Co si dáme k páteční večeři?',
    description: 'Vyber klidně víc jídel, kuchaři uvaří to vítězné.',
    options: ['Špagety', 'Langoše', 'Palačinky', 'Guláš s knedlíkem'],
    multiple: true,
    anonymous: true,
    createdHoursAgo: 6,
    deadlineHoursAhead: 50,
    closedHoursAgo: null,
    votes: { Kuba: [1, 2], Eliška: [2], Adam: [0, 1], Matěj: [3], Lucka: [2, 3] },
  },
  {
    id: 'nazev-oddilu',
    title: 'Jak se bude jmenovat náš oddíl?',
    description: '',
    options: ['Kloboučníci', 'Bobři', 'Divoké kachny', 'Lesní skřítci'],
    multiple: false,
    anonymous: true,
    createdHoursAgo: 60,
    deadlineHoursAhead: null,
    closedHoursAgo: 18,
    votes: {
      Jana: [0],
      Kuba: [0],
      Míša: [2],
      Tom: [0],
      Eliška: [1],
      Adam: [2],
      Bára: [0],
      Vojta: [3],
      Terka: [0],
      Lucka: [2],
    },
  },
];

// The collections of the turnus this script owns: emptied before every run.
const MANAGED = [
  'reservations',
  'reservationCounts',
  'rewardBids',
  'rewardBidCounts',
  'punishTargetCounts',
  'taskClaims',
  'purchases',
  'polls',
  'proposals',
];

/** Players' ideas waiting on the organizer (spec 5): Jana's fill two of her three slots. */
const PROPOSALS: readonly {
  readonly by: Name;
  readonly slot: number;
  readonly hoursAgo: number;
  readonly data: Record<string, unknown>;
}[] = [
  {
    by: 'Jana',
    slot: 0,
    hoursAgo: 5,
    data: {
      kind: 'task',
      name: loc('Ranní rozcvička'),
      description: loc('Vedeš rozcvičku pro všechny před snídaní.'),
      categories: [],
      difficulty: 2,
      minPlayers: 1,
      maxPlayers: 1,
    },
  },
  {
    by: 'Jana',
    slot: 1,
    hoursAgo: 3,
    data: {
      kind: 'reward',
      name: loc('Píseň na přání'),
      description: loc('Ostatní ti u večeře zazpívají, co si vybereš.'),
      categories: [],
      price: 120,
      form: 'punish_all',
      minTargets: 0,
      maxTargets: 0,
    },
  },
  {
    by: 'Matěj',
    slot: 0,
    hoursAgo: 1,
    data: {
      kind: 'task',
      name: loc('Štafeta s vodou'),
      description: loc('Přeneste ve dvojici kelímek vody přes hřiště a nic nevylijte.'),
      categories: [],
      difficulty: 3,
      minPlayers: 2,
      maxPlayers: 2,
    },
  },
];

const ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const autoId = (): string =>
  Array.from({ length: 20 }, () => ID_CHARS[randomInt(ID_CHARS.length)]).join('');

function countBy(keys: readonly string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const key of keys) counts[key] = (counts[key] ?? 0) + 1;
  return counts;
}

const catalogIndex = (id: string): number => Number(id.split('-')[1]);

interface Entry {
  readonly hoursAgo: number;
  readonly delta: number;
  readonly data: Record<string, unknown>;
}

/**
 * Every document of the demo round as `{ path, data }`, timed relative to `now`. The catalog,
 * the turnus defaults and the codes come from `seed/documents.ts`.
 */
export function buildDemoRound(now: number): SeedDocument[] {
  const at = (hoursAgo: number): Timestamp => Timestamp.fromMillis(now - hoursAgo * HOUR);
  const inHours = (hours: number): Timestamp => Timestamp.fromMillis(now + hours * HOUR);
  const root = `turnuses/${T}`;
  const seed = buildSeedDocuments();

  const seedData = (path: string): Record<string, unknown> => {
    const found = seed.find((d) => d.path === path);
    if (found === undefined) throw new Error(`seed/documents.ts has no ${path}`);
    return found.data;
  };
  const under = (prefix: string) =>
    new Map(
      seed
        .filter((d) => d.path.startsWith(prefix))
        .map((d) => [d.path.slice(prefix.length), d.data] as const),
    );

  const taskDocs = under(`${root}/tasks/`);
  const rewardDocs = under(`${root}/rewards/`);
  const task = (id: string): CatalogTask => {
    const data = taskDocs.get(id);
    if (data === undefined) throw new Error(`no task ${id}`);
    return data as unknown as CatalogTask;
  };
  const reward = (id: string): CatalogReward => {
    const data = rewardDocs.get(id);
    if (data === undefined) throw new Error(`no reward ${id}`);
    return data as unknown as CatalogReward;
  };
  // A category key is the `cs` text of a tag, so take it from a task that carries it.
  const categoryOf = (id: string): string => task(id).categories[0].cs;

  taskDocs.set(GROUP_TASK_ID, {
    name: loc('Stavba hráze'),
    description: loc('Postavíte na potoce hráz, která udrží vodu až do večeře'),
    difficulty: 4,
    minPlayers: 3,
    maxPlayers: 4,
    categories: task('task-2').categories,
    coinReward: 80 + 20 * 4,
    manualCoins: false,
    active: true,
  });

  const docs: SeedDocument[] = [];
  const put = (path: string, data: Record<string, unknown>): void => {
    docs.push({ path, data });
  };

  // Rounds 1 and 2 settled, the coin history that explains every balance.
  const settlement = (name: Name, round: 1 | 2) => {
    const held = ROUNDS[name][round - 1];
    if (held === null) {
      return { outcome: 'no_task' as Outcome, delta: -NO_PICK_PENALTY, taskName: null };
    }
    const { name: taskName, coinReward } = task(held.task);
    return held.done
      ? { outcome: 'completed' as Outcome, delta: coinReward, taskName }
      : { outcome: 'failed' as Outcome, delta: -FAIL_PENALTY, taskName };
  };

  const ledger = {} as Record<Name, Entry[]>;
  for (const name of PLAYERS) ledger[name] = [];
  const record = (name: Name, hoursAgo: number, data: Record<string, unknown>): void => {
    ledger[name].push({
      hoursAgo,
      delta: data.delta as number,
      data: { ...data, createdAt: at(hoursAgo) },
    });
  };

  for (const round of [1, 2] as const) {
    const hoursAgo = EVENING_HOURS_AGO[round];
    // `seq` is the append order within one evaluation: settlements first, then the rewards paid.
    let seq = 0;
    for (const name of PLAYERS) {
      const { outcome, delta, taskName } = settlement(name, round);
      record(name, hoursAgo, {
        kind: 'task',
        day: round,
        delta,
        taskName: taskName ?? loc(''),
        outcome,
        seq: seq++,
      });
    }
    if (round === 2) {
      for (const win of PURCHASES) {
        const { name: rewardName, form } = reward(win.reward);
        record(win.buyer, hoursAgo, {
          kind: 'reward',
          day: round,
          delta: -win.price,
          rewardName,
          form,
          seq: seq++,
        });
      }
    }
  }
  for (const adjust of ADJUSTS) {
    record(adjust.name, adjust.hoursAgo, {
      kind: 'adjust',
      day: adjust.day,
      delta: adjust.delta,
      note: adjust.note,
      seq: 0,
    });
  }

  const sum = (entries: readonly Entry[]): number =>
    entries.reduce((total, entry) => total + entry.delta, 0);
  const coinsBefore = (name: Name): number =>
    sum(ledger[name].filter((entry) => entry.hoursAgo > EVENING_HOURS_AGO[2]));
  const coinsAfterSettlement = (name: Name): number =>
    coinsBefore(name) + settlement(name, 2).delta;
  const paidBefore = (name: Name, rewardId: string): number =>
    PURCHASES.filter(
      (win) => win.buyer === name && catalogIndex(win.reward) < catalogIndex(rewardId),
    ).reduce((total, win) => total + win.price, 0);
  const coinsAfter = (name: Name): number =>
    coinsAfterSettlement(name) -
    PURCHASES.filter((win) => win.buyer === name).reduce((total, win) => total + win.price, 0);
  const purchaseOf = (rewardId: string): Win => {
    const win = PURCHASES.find((candidate) => candidate.reward === rewardId);
    if (win === undefined) throw new Error(`nobody won ${rewardId}`);
    return win;
  };

  // How the reservations for round 3 ended at the second evaluation. Bára lost Jana's task to her,
  // since the poorer one wins.
  const reservationResult = (name: Name): Record<string, unknown> | null => {
    if (name === 'Jana') {
      return { outcome: 'won', taskName: task('task-3').name, partnerNames: [], rivals: 1 };
    }
    if (name === 'Bára') {
      return {
        outcome: 'lost',
        taskName: task('task-3').name,
        partnerNames: [],
        winnerNames: ['Jana'],
        winnerBalance: coinsAfter('Jana'),
        balance: coinsAfter('Bára'),
        rankReason: 'poorer',
      };
    }
    if (GROUP.includes(name)) {
      return {
        outcome: 'won',
        taskName: task(GROUP_TASK_ID).name,
        partnerNames: GROUP.filter((other) => other !== name),
        rivals: 0,
      };
    }
    if (name === UNANSWERED.from) {
      return {
        outcome: 'pairUnanswered',
        taskName: task(UNANSWERED.task).name,
        partnerNames: [UNANSWERED.to],
      };
    }
    return null;
  };

  // The player's bids on the second evening, in catalog order like the auction ran them.
  const bidResults = (name: Name): Record<string, unknown>[] => {
    const won = PURCHASES.filter((win) => win.buyer === name).map((win) => {
      const { name: rewardName, description, form } = reward(win.reward);
      const row = {
        outcome: 'won',
        rewardName,
        description,
        form,
        amount: win.price,
        targetNames: win.targets ?? [],
        droppedTargetNames: [],
      };
      return { rewardId: win.reward, row };
    });
    const lost = LOST_BIDS.filter((bid) => bid.name === name).map((bid) => {
      const winner = purchaseOf(bid.reward);
      const shared = {
        rewardName: reward(bid.reward).name,
        amount: bid.amount,
        winnerName: winner.buyer,
        winningAmount: winner.price,
      };
      const row =
        bid.outcome === 'outbid'
          ? { outcome: 'outbid', ...shared }
          : {
              outcome: 'unaffordable',
              ...shared,
              balance: coinsAfterSettlement(name) - paidBefore(name, bid.reward),
            };
      return { rewardId: bid.reward, row };
    });
    return [...won, ...lost]
      .sort((a, b) => catalogIndex(a.rewardId) - catalogIndex(b.rewardId))
      .map(({ row }) => row);
  };

  const targetedBy = (name: Name): Record<string, unknown>[] =>
    PURCHASES.filter((win) => {
      if (win.buyer === name) return false;
      const { form } = reward(win.reward);
      return form === 'punish_all' || (win.targets ?? []).includes(name);
    }).map((win) => {
      const { name: rewardName, description, form } = reward(win.reward);
      return { form, rewardName, description, buyerName: win.buyer };
    });

  const roundResult = (name: Name): Record<string, unknown> => {
    const held = ROUNDS[name][1];
    const { outcome, delta, taskName } = settlement(name, 2);
    const partnerNames =
      held === null
        ? []
        : PLAYERS.filter((other) => other !== name && ROUNDS[other][1]?.task === held.task);
    return {
      playerId: playerId(name),
      day: 2,
      coinsBefore: coinsBefore(name),
      coinsAfterSettlement: coinsAfterSettlement(name),
      coinsAfter: coinsAfter(name),
      task: { outcome, taskName, partnerNames, delta, nominal: delta },
      reservation: reservationResult(name),
      lapsedInvites:
        name === UNANSWERED.to
          ? [{ fromName: UNANSWERED.from, taskName: task(UNANSWERED.task).name }]
          : [],
      bids: bidResults(name),
      targetedBy: targetedBy(name),
      createdAt: at(EVENING_HOURS_AGO[2]),
    };
  };

  // The turnus, its codes and its catalog. A task a player held in rounds 1 or 2 is used up.
  put(root, {
    ...seedData(root),
    currentDay: 3,
    dayLocked: false,
    startingCoins: 0,
    failPenalty: FAIL_PENALTY,
    noPickPenalty: NO_PICK_PENALTY,
    allowNegativeBalance: true,
    maxActiveRewardsPerPlayer: 2,
    maxActivePunishesPerPlayer: 1,
    publicProfiles: true,
    allowTaskSwitch: true,
    currentDayCategories: [categoryOf('task-2'), categoryOf('task-0'), PAIR_TYPE_KEY],
    nextDayCategories: [categoryOf('task-4'), categoryOf('task-10')],
  });
  put(`${root}/private/config`, seedData(`${root}/private/config`));
  for (const [id, data] of taskDocs) {
    const usedBy = PLAYERS.filter((name) => ROUNDS[name].some((held) => held?.task === id));
    put(`${root}/tasks/${id}`, { ...data, usedByPlayerIds: playerIds(usedBy) });
  }
  for (const [id, data] of rewardDocs) put(`${root}/rewards/${id}`, data);

  // The players, each with the task they hold this round.
  const activeTasks = new Map<Name, Record<string, unknown>>();
  for (const { task: id, members } of CURRENT_TASKS) {
    const { name, description, difficulty, coinReward } = task(id);
    for (const member of members) {
      const partners = members.filter((other) => other !== member);
      activeTasks.set(member, {
        taskId: id,
        name,
        description,
        difficulty,
        coinReward,
        partnerIds: playerIds(partners),
        partnerNames: [...partners],
      });
    }
  }
  for (const name of PLAYERS) {
    const path = `${root}/players/${playerId(name)}`;
    const activeTask = activeTasks.get(name) ?? null;
    put(path, {
      name,
      coins: sum(ledger[name]),
      status: 'approved',
      ownerUids: [],
      needsPick: activeTask === null,
      activeTask,
      createdByUid: 'seed',
    });
    put(`${path}/private/auth`, { recoveryPin: PIN });
    for (const entry of ledger[name]) put(`${path}/ledger/${autoId()}`, entry.data);
    put(`${path}/roundResults/2`, roundResult(name));
  }
  const pendingPath = `${root}/players/player-${PLAYERS.length}`;
  put(pendingPath, {
    name: PENDING_PLAYER,
    coins: 0,
    status: 'pending',
    ownerUids: [],
    needsPick: false,
    activeTask: null,
    createdByUid: 'seed',
  });
  put(`${pendingPath}/private/auth`, { recoveryPin: PIN });

  put(`${root}/players/${playerId(WITHDRAWN.to)}/notices/${autoId()}`, {
    kind: 'inviteWithdrawn',
    round: 'next',
    fromPlayerId: playerId(WITHDRAWN.from),
    fromName: WITHDRAWN.from,
    taskId: WITHDRAWN.task,
    taskName: task(WITHDRAWN.task).name,
    day: 3,
    createdAt: at(WITHDRAWN.hoursAgo),
  });

  // The tasks taken during this round keep their first-come marker; a pair names its invitee.
  for (const { task: id, members, pickedHoursAgo } of CURRENT_TASKS) {
    if (pickedHoursAgo === undefined) continue;
    const [initiator, invitee] = members;
    put(`${root}/taskClaims/3_${id}`, {
      day: 3,
      taskId: id,
      playerId: playerId(initiator),
      ...(invitee === undefined ? {} : { invitee: playerId(invitee), accepted: true }),
      createdAt: at(pickedHoursAgo),
    });
  }

  // What the second evening's auction sold, still owned during round 3.
  for (const win of PURCHASES) {
    const { name: rewardName, description, form } = reward(win.reward);
    const targets = win.targets ?? [];
    put(`${root}/purchases/2_${win.reward}`, {
      day: 2,
      buyerId: playerId(win.buyer),
      buyerName: win.buyer,
      rewardId: win.reward,
      rewardName,
      description,
      price: win.price,
      form,
      targetIds: playerIds(targets),
      targetNames: [...targets],
      refunded: false,
      createdAt: at(EVENING_HOURS_AGO[2]),
    });
  }

  // Round 4 reservations and their public side: interest per task (a pair counts once) and who
  // holds one. Lucka's flag went down when she withdrew her invite to Jana.
  for (const reservation of RESERVATIONS) {
    const { name, minPlayers, maxPlayers } = task(reservation.task);
    const { invitee } = reservation;
    put(`${root}/reservations/${playerId(reservation.by)}`, {
      playerId: playerId(reservation.by),
      day: 4,
      taskId: reservation.task,
      taskName: name,
      minPlayers,
      maxPlayers,
      invitees: invitee === undefined ? [] : [playerId(invitee)],
      responses:
        invitee !== undefined && reservation.accepted === true
          ? { [playerId(invitee)]: 'accepted' }
          : {},
      createdAt: at(reservation.hoursAgo),
    });
  }
  const holders = RESERVATIONS.flatMap((reservation) =>
    reservation.invitee !== undefined && reservation.accepted === true
      ? [reservation.by, reservation.invitee]
      : [reservation.by],
  );
  put(`${root}/reservationCounts/4`, {
    counts: countBy(RESERVATIONS.map((reservation) => reservation.task)),
    players: {
      [playerId(WITHDRAWN.from)]: false,
      ...Object.fromEntries(holders.map((name) => [playerId(name), true])),
    },
  });

  // Tonight's sealed bids, the public interest per reward, and the live punishment tally.
  for (const bid of BIDS) {
    put(`${root}/rewardBids/${playerId(bid.by)}_${bid.reward}`, {
      playerId: playerId(bid.by),
      day: 3,
      rewardId: bid.reward,
      amount: bid.amount,
      targetIds: playerIds(bid.targets ?? []),
      createdAt: at(bid.hoursAgo),
    });
  }
  put(`${root}/rewardBidCounts/3`, { counts: countBy(BIDS.map((bid) => bid.reward)) });
  put(`${root}/punishTargetCounts/3`, {
    counts: countBy(BIDS.flatMap((bid) => playerIds(bid.targets ?? []))),
  });

  // The polls, each vote a ballot plus the voter's marker pointing at it. An anonymous ballot
  // carries no name.
  for (const poll of POLLS) {
    const path = `${root}/polls/${poll.id}`;
    put(path, {
      title: poll.title,
      description: poll.description,
      options: [...poll.options],
      multiple: poll.multiple,
      anonymous: poll.anonymous,
      deadline: poll.deadlineHoursAhead === null ? null : inHours(poll.deadlineHoursAhead),
      closedAt: poll.closedHoursAgo === null ? null : at(poll.closedHoursAgo),
      createdAt: at(poll.createdHoursAgo),
    });
    for (const name of PLAYERS) {
      const choices = poll.votes[name];
      if (choices === undefined) continue;
      const ballotId = autoId();
      put(
        `${path}/ballots/${ballotId}`,
        poll.anonymous
          ? { choices: [...choices] }
          : { choices: [...choices], playerId: playerId(name) },
      );
      put(`${path}/voters/${playerId(name)}`, { ballotId });
    }
  }

  for (const proposal of PROPOSALS) {
    const pid = playerId(proposal.by);
    put(`${root}/proposals/${pid}_${proposal.slot}`, {
      ...proposal.data,
      playerId: pid,
      playerName: proposal.by,
      createdAt: at(proposal.hoursAgo),
    });
  }

  return docs;
}

/**
 * Empties what this script owns in the demo turnus: the players' coin history, round results and
 * notices, the polls with their votes, and the round's collections. Returns the players' current
 * owners by path, so a claimed character stays claimed.
 */
async function clearGameState(db: Firestore): Promise<Map<string, unknown>> {
  const players = await getDocs(collection(db, 'turnuses', T, 'players'));
  const polls = await getDocs(collection(db, 'turnuses', T, 'polls'));
  const paths = [
    ...players.docs.flatMap((player) =>
      ['ledger', 'roundResults', 'notices'].map((sub) => `${player.ref.path}/${sub}`),
    ),
    ...polls.docs.flatMap((poll) => ['ballots', 'voters'].map((sub) => `${poll.ref.path}/${sub}`)),
    ...MANAGED.map((name) => `turnuses/${T}/${name}`),
  ];
  for (const path of paths) {
    const snapshot = await getDocs(collection(db, path));
    await Promise.all(snapshot.docs.map((existing) => deleteDoc(existing.ref)));
  }
  return new Map(players.docs.map((player) => [player.ref.path, player.data().ownerUids]));
}

async function main(): Promise<void> {
  try {
    await fetch(`http://${HOST}:${PORT}/`);
  } catch {
    throw new Error(
      `Firestore emulator not reachable at ${HOST}:${PORT}, start it with npm run dev`,
    );
  }
  const documents = buildDemoRound(Date.now());

  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { host: HOST, port: PORT },
  });
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore;
    const owners = await clearGameState(db);
    await Promise.all(
      documents.map(({ path, data }) => {
        const owned = owners.get(path);
        return setDoc(doc(db, path), Array.isArray(owned) ? { ...data, ownerUids: owned } : data);
      }),
    );
  });
  await testEnv.cleanup();

  console.log(
    `Seeded round 3 of turnus "${T}": ${PLAYERS.length} players and 1 pending, ` +
      `${PURCHASES.length} rewards won, ${RESERVATIONS.length} reservations, ` +
      `${BIDS.length} bids, ${POLLS.length} polls, ${PROPOSALS.length} proposals. ` +
      `Claim Jana with PIN ${PIN}.`,
  );
}

main().catch((error: unknown) => {
  console.error('Demo round seed failed:', error);
  process.exitCode = 1;
});
