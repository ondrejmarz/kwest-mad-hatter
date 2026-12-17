import { describe, expect, it } from 'vitest';

import { PlayerId, PollId } from '../ids';
import {
  isPollOpen,
  MAX_POLL_OPTIONS,
  type Poll,
  type PollDraft,
  pollEndedAt,
  resultsVisible,
  sortPolls,
  tallyPoll,
  validateChoices,
  validatePollDraft,
} from '../poll';

const NOW = 1_000_000;

const poll = (overrides: Partial<Poll> = {}): Poll => ({
  id: PollId('p1'),
  title: 'Kam na výlet?',
  description: '',
  options: ['Hory', 'Voda', 'Les'],
  multiple: false,
  anonymous: true,
  deadline: null,
  closedAt: null,
  createdAt: 0,
  ...overrides,
});

const draft = (overrides: Partial<PollDraft> = {}): PollDraft => ({
  title: 'Kam na výlet?',
  description: '',
  options: ['Hory', 'Voda'],
  multiple: false,
  anonymous: true,
  deadline: null,
  ...overrides,
});

describe('isPollOpen and pollEndedAt', () => {
  it('runs with no deadline until closed by hand', () => {
    expect(isPollOpen(poll(), NOW)).toBe(true);
    expect(pollEndedAt(poll(), NOW)).toBeNull();
    const closed = poll({ closedAt: NOW - 5 });
    expect(isPollOpen(closed, NOW)).toBe(false);
    expect(pollEndedAt(closed, NOW)).toBe(NOW - 5);
  });

  it('ends at the deadline', () => {
    expect(isPollOpen(poll({ deadline: NOW + 1 }), NOW)).toBe(true);
    expect(isPollOpen(poll({ deadline: NOW }), NOW)).toBe(false);
    expect(pollEndedAt(poll({ deadline: NOW - 10 }), NOW)).toBe(NOW - 10);
  });

  it('ends at whichever came first, closing early or the deadline', () => {
    expect(pollEndedAt(poll({ deadline: NOW + 50, closedAt: NOW - 1 }), NOW)).toBe(NOW - 1);
    expect(pollEndedAt(poll({ deadline: NOW - 20, closedAt: NOW - 1 }), NOW)).toBe(NOW - 20);
  });
});

describe('validatePollDraft', () => {
  it('trims the text and drops blank option rows', () => {
    const result = validatePollDraft(
      draft({ title: '  Výlet ', description: ' kam? ', options: [' Hory ', '', '  ', 'Voda'] }),
      NOW,
    );
    expect(result).toEqual({
      ok: true,
      value: draft({ title: 'Výlet', description: 'kam?', options: ['Hory', 'Voda'] }),
    });
  });

  it('needs a title', () => {
    expect(validatePollDraft(draft({ title: '   ' }), NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_TITLE_REQUIRED' },
    });
  });

  it('needs two to ten options', () => {
    expect(validatePollDraft(draft({ options: ['Hory', ' '] }), NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_TOO_FEW_OPTIONS', min: 2 },
    });
    const many = Array.from({ length: MAX_POLL_OPTIONS + 1 }, (_, index) => `M${index}`);
    expect(validatePollDraft(draft({ options: many }), NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_TOO_MANY_OPTIONS', max: MAX_POLL_OPTIONS },
    });
  });

  it('refuses the same option twice, case aside', () => {
    expect(validatePollDraft(draft({ options: ['Hory', 'Voda', 'hory '] }), NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_DUPLICATE_OPTION', option: 'hory' },
    });
  });

  it('needs a deadline still ahead, unless an edit keeps the one it had', () => {
    expect(validatePollDraft(draft({ deadline: NOW }), NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_DEADLINE_PAST' },
    });
    expect(validatePollDraft(draft({ deadline: NOW + 1 }), NOW).ok).toBe(true);
    const ended = { poll: poll({ deadline: NOW - 1 }), hasVotes: false };
    expect(validatePollDraft(draft({ deadline: NOW - 1 }), NOW, ended).ok).toBe(true);
    const running = { poll: poll({ deadline: NOW + 5 }), hasVotes: false };
    expect(validatePollDraft(draft({ deadline: NOW - 2 }), NOW, running)).toEqual({
      ok: false,
      error: { code: 'POLL_DEADLINE_PAST' },
    });
  });

  it('never moves the deadline of a finished poll, so it cannot open again', () => {
    const ended = { poll: poll({ deadline: NOW - 1 }), hasVotes: true };
    expect(validatePollDraft(draft({ deadline: NOW + 100 }), NOW, ended)).toEqual({
      ok: false,
      error: { code: 'POLL_CLOSED' },
    });
    const closedByHand = { poll: poll({ closedAt: NOW - 1 }), hasVotes: false };
    expect(validatePollDraft(draft({ title: 'Opraveno' }), NOW, closedByHand).ok).toBe(true);
    expect(validatePollDraft(draft({ deadline: NOW + 100 }), NOW, closedByHand)).toEqual({
      ok: false,
      error: { code: 'POLL_CLOSED' },
    });
  });

  it('lets an edit change anything while nobody has voted', () => {
    const existing = { poll: poll(), hasVotes: false };
    const changed = draft({ options: ['A', 'B'], multiple: true, anonymous: false });
    expect(validatePollDraft(changed, NOW, existing).ok).toBe(true);
  });

  it('keeps the options, the choice type and anonymity once someone voted', () => {
    const existing = { poll: poll(), hasVotes: true };
    const same = draft({ title: 'Nový název', options: ['Hory', 'Voda', 'Les'] });
    expect(validatePollDraft(same, NOW, existing).ok).toBe(true);
    const refused = { ok: false, error: { code: 'POLL_HAS_VOTES' } };
    expect(validatePollDraft(draft({ options: ['Hory', 'Voda'] }), NOW, existing)).toEqual(refused);
    expect(
      validatePollDraft({ ...same, options: ['Hory', 'Voda', 'Pole'] }, NOW, existing),
    ).toEqual(refused);
    expect(validatePollDraft({ ...same, multiple: true }, NOW, existing)).toEqual(refused);
    expect(validatePollDraft({ ...same, anonymous: false }, NOW, existing)).toEqual(refused);
  });
});

describe('validateChoices', () => {
  it('sorts the choices and keeps each once', () => {
    expect(validateChoices(poll({ multiple: true }), [2, 0, 2], NOW)).toEqual({
      ok: true,
      value: [0, 2],
    });
  });

  it('refuses a vote once the poll is over', () => {
    expect(validateChoices(poll({ closedAt: 1 }), [0], NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_CLOSED' },
    });
  });

  it('needs at least one option', () => {
    expect(validateChoices(poll(), [], NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_CHOICE_REQUIRED' },
    });
  });

  it('allows only one option in a single choice poll', () => {
    expect(validateChoices(poll(), [0, 1], NOW)).toEqual({
      ok: false,
      error: { code: 'POLL_SINGLE_CHOICE' },
    });
  });

  it('refuses options the poll does not have', () => {
    const invalid = { ok: false, error: { code: 'POLL_INVALID_CHOICE' } };
    expect(validateChoices(poll(), [3], NOW)).toEqual(invalid);
    expect(validateChoices(poll(), [-1], NOW)).toEqual(invalid);
    expect(validateChoices(poll(), [0.5], NOW)).toEqual(invalid);
  });
});

describe('tallyPoll', () => {
  const ada = PlayerId('ada');
  const bea = PlayerId('bea');

  it('counts each option and names its voters in a public poll', () => {
    const tally = tallyPoll(poll({ anonymous: false, multiple: true }), [
      { choices: [0, 2], playerId: ada },
      { choices: [2, 2], playerId: bea },
      { choices: [7], playerId: null },
    ]);
    expect(tally).toEqual({ counts: [1, 0, 2], voters: 3, voterIds: [[ada], [], [ada, bea]] });
  });

  it('names nobody in an anonymous poll', () => {
    const tally = tallyPoll(poll(), [{ choices: [1], playerId: ada }]);
    expect(tally).toEqual({ counts: [0, 1, 0], voters: 1, voterIds: [[], [], []] });
  });
});

describe('resultsVisible', () => {
  it('shows the results after voting, after the end, and to the organizer', () => {
    expect(resultsVisible(true, false, false)).toBe(false);
    expect(resultsVisible(true, true, false)).toBe(true);
    expect(resultsVisible(false, false, false)).toBe(true);
    expect(resultsVisible(true, false, true)).toBe(true);
  });
});

describe('sortPolls', () => {
  it('puts the open polls newest first and the finished ones by when they ended', () => {
    const fresh = poll({ id: PollId('fresh'), createdAt: 30 });
    const older = poll({ id: PollId('older'), createdAt: 10, deadline: NOW + 5 });
    const endedLong = poll({ id: PollId('long'), closedAt: 100 });
    const endedLately = poll({ id: PollId('lately'), deadline: NOW - 1 });
    const { open, closed } = sortPolls([older, endedLong, fresh, endedLately], NOW);
    expect(open.map((p) => p.id)).toEqual(['fresh', 'older']);
    expect(closed.map((p) => p.id)).toEqual(['lately', 'long']);
  });
});
