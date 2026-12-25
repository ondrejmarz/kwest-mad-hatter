import { describe, expect, it } from 'vitest';

import { Day, PlayerId } from '../ids';
import {
  freeProposalSlot,
  MAX_PROPOSAL_DESCRIPTION_LENGTH,
  MAX_PROPOSAL_NAME_LENGTH,
  MAX_REASON_LENGTH,
  planApproval,
  planRejection,
  type Proposal,
  proposalId,
  type ProposalDraft,
  proposedReward,
  proposedTask,
  type RewardProposalFields,
  type TaskProposalFields,
  validateProposalDraft,
  validateReason,
} from '../proposal';

import { loc } from './fixtures';

const P1 = PlayerId('p1');
const text = (cs: string, en = '', de = '') => ({ cs, en, de });

const taskDraft = (over: Partial<TaskProposalFields> = {}): TaskProposalFields => ({
  kind: 'task',
  name: text('Zpívat u ohně'),
  description: text('Zazpívej jednu píseň.'),
  categories: [loc('Večer')],
  difficulty: 2,
  minPlayers: 1,
  maxPlayers: 1,
  ...over,
});

const rewardDraft = (over: Partial<RewardProposalFields> = {}): RewardProposalFields => ({
  kind: 'reward',
  name: text('Dřepy pro někoho'),
  description: text(''),
  categories: [],
  price: 80,
  form: 'punish_someone',
  minTargets: 1,
  maxTargets: 2,
  ...over,
});

const proposal = (draft: ProposalDraft = taskDraft()): Proposal => ({
  ...draft,
  id: proposalId(P1, 0),
  playerId: P1,
  playerName: 'Jana',
  createdAt: 1,
});

describe('proposal slots', () => {
  it('names a slot after the player', () => {
    expect(proposalId(P1, 2)).toBe('p1_2');
  });

  it('gives the first slot no waiting proposal holds', () => {
    expect(freeProposalSlot(P1, [])).toBe(0);
    expect(freeProposalSlot(P1, ['p1_0', 'p1_2'])).toBe(1);
    expect(freeProposalSlot(P1, ['p2_0', 'p1_0'])).toBe(1);
  });

  it('has none while three wait', () => {
    expect(freeProposalSlot(P1, ['p1_0', 'p1_1', 'p1_2'])).toBeNull();
  });
});

describe('validateProposalDraft', () => {
  it('accepts a task and trims its texts', () => {
    const result = validateProposalDraft(taskDraft({ name: text('', ' Sing ') }));
    expect(result).toEqual({ ok: true, value: taskDraft({ name: text('', 'Sing') }) });
  });

  it('wants a name in some language', () => {
    expect(validateProposalDraft(taskDraft({ name: text('  ') }))).toEqual({
      ok: false,
      error: { code: 'PROPOSAL_NAME_REQUIRED' },
    });
  });

  it('refuses a name or description that is too long', () => {
    expect(
      validateProposalDraft(taskDraft({ name: text('x'.repeat(MAX_PROPOSAL_NAME_LENGTH + 1)) })),
    ).toEqual({ ok: false, error: { code: 'PROPOSAL_TOO_LONG', max: MAX_PROPOSAL_NAME_LENGTH } });
    expect(
      validateProposalDraft(
        taskDraft({ description: text('', 'x'.repeat(MAX_PROPOSAL_DESCRIPTION_LENGTH + 1)) }),
      ),
    ).toEqual({
      ok: false,
      error: { code: 'PROPOSAL_TOO_LONG', max: MAX_PROPOSAL_DESCRIPTION_LENGTH },
    });
  });

  it('refuses too many categories', () => {
    const categories = Array.from({ length: 11 }, (_, index) => loc(`c${index}`));
    expect(validateProposalDraft(taskDraft({ categories })).ok).toBe(false);
  });

  it('refuses a difficulty or a size the game does not know', () => {
    for (const over of [
      { difficulty: 0 },
      { difficulty: 7 },
      { difficulty: 2.5 },
      { minPlayers: 0 },
      { minPlayers: 3, maxPlayers: 2 },
      { maxPlayers: 21 },
    ]) {
      expect(validateProposalDraft(taskDraft(over))).toEqual({
        ok: false,
        error: { code: 'PROPOSAL_INVALID' },
      });
    }
  });

  it('accepts a reward with targets only for a punishment of some players', () => {
    expect(validateProposalDraft(rewardDraft()).ok).toBe(true);
    expect(
      validateProposalDraft(rewardDraft({ form: 'reward', minTargets: 0, maxTargets: 0 })).ok,
    ).toBe(true);
    expect(validateProposalDraft(rewardDraft({ form: 'punish_all' })).ok).toBe(false);
    expect(validateProposalDraft(rewardDraft({ minTargets: 0 })).ok).toBe(false);
    expect(validateProposalDraft(rewardDraft({ minTargets: 2, maxTargets: 1 })).ok).toBe(false);
  });

  it('wants a whole price of no fewer than 0 coins', () => {
    for (const price of [-1, 1.5, 100001]) {
      expect(validateProposalDraft(rewardDraft({ price }))).toEqual({
        ok: false,
        error: { code: 'PROPOSAL_PRICE_INVALID' },
      });
    }
    expect(validateProposalDraft(rewardDraft({ price: 0 })).ok).toBe(true);
  });
});

describe('the item a proposal describes', () => {
  it('opens a task on the formula coins', () => {
    expect(proposedTask(taskDraft({ difficulty: 3 }))).toEqual({
      name: text('Zpívat u ohně'),
      description: text('Zazpívej jednu píseň.'),
      categories: [loc('Večer')],
      difficulty: 3,
      minPlayers: 1,
      maxPlayers: 1,
      coinReward: 140,
    });
  });

  it('opens a reward as proposed', () => {
    expect(proposedReward(rewardDraft())).toEqual({
      name: text('Dřepy pro někoho'),
      description: text(''),
      categories: [],
      price: 80,
      form: 'punish_someone',
      minTargets: 1,
      maxTargets: 2,
    });
  });
});

describe('planApproval', () => {
  it('pays the author and tells them, when the group pays for proposals', () => {
    const plan = planApproval(proposal(), loc('Zpívání'), 30, Day(3));
    expect(plan).toEqual({
      proposedBy: { playerId: P1, playerName: 'Jana' },
      coins: 30,
      entry: {
        kind: 'proposal',
        day: Day(3),
        delta: 30,
        itemName: loc('Zpívání'),
        itemKind: 'task',
      },
      notice: {
        kind: 'proposalApproved',
        proposalId: 'p1_0',
        itemKind: 'task',
        itemName: loc('Zpívání'),
        reason: '',
        coins: 30,
        day: Day(3),
      },
    });
  });

  it('writes no coins when the group pays nothing', () => {
    const plan = planApproval(proposal(rewardDraft()), loc('Dřepy'), 0, Day(1));
    expect(plan.coins).toBe(0);
    expect(plan.entry).toBeNull();
    expect(plan.notice).toMatchObject({ itemKind: 'reward', coins: 0 });
    expect(planApproval(proposal(), loc('x'), -5, Day(1)).coins).toBe(0);
  });
});

describe('planRejection', () => {
  it('tells the author why, under the name they proposed', () => {
    expect(planRejection(proposal(), '  Už máme podobný. ', Day(2))).toEqual({
      ok: true,
      value: {
        kind: 'proposalRejected',
        proposalId: 'p1_0',
        itemKind: 'task',
        itemName: text('Zpívat u ohně'),
        reason: 'Už máme podobný.',
        coins: 0,
        day: Day(2),
      },
    });
  });

  it('wants a short reason', () => {
    expect(planRejection(proposal(), ' ', Day(2))).toEqual({
      ok: false,
      error: { code: 'REASON_REQUIRED' },
    });
    expect(validateReason('x'.repeat(MAX_REASON_LENGTH + 1))).toEqual({
      ok: false,
      error: { code: 'REASON_TOO_LONG', max: MAX_REASON_LENGTH },
    });
  });
});
