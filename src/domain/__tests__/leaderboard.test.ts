import { describe, expect, it } from 'vitest';

import { PlayerId } from '../ids';
import { type LeaderboardScore, rankLeaderboard } from '../leaderboard';

const score = (id: string, value: number): LeaderboardScore => ({ playerId: PlayerId(id), value });
const ids = (rows: readonly { playerId: string }[]): readonly string[] =>
  rows.map((row) => row.playerId);

// Seven players, already in name order as the caller passes them.
const scores = [
  score('ada', 3),
  score('bea', 9),
  score('cyr', 5),
  score('dan', 1),
  score('eva', 7),
  score('fil', 2),
  score('gus', 8),
];

describe('rankLeaderboard', () => {
  it('ranks the highest value first and cuts the board to its size', () => {
    const board = rankLeaderboard(scores, null, 5);
    expect(ids(board.top)).toEqual(['bea', 'gus', 'eva', 'cyr', 'ada']);
    expect(board.top.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(board.viewer).toBeNull();
  });

  it('lets equal values share a place, keeping the order they came in', () => {
    const board = rankLeaderboard([score('cyr', 3), score('ada', 5), score('bea', 5)], null, 5);
    expect(ids(board.top)).toEqual(['ada', 'bea', 'cyr']);
    expect(board.top.map((row) => row.rank)).toEqual([1, 1, 3]);
  });

  it('keeps a viewer who made the top in place, with no extra row', () => {
    const board = rankLeaderboard(scores, PlayerId('cyr'), 5);
    expect(ids(board.top)).toEqual(['bea', 'gus', 'eva', 'cyr', 'ada']);
    expect(board.viewer).toBeNull();
  });

  it('puts a viewer outside the top in place of the last row, with their real place', () => {
    const board = rankLeaderboard(scores, PlayerId('dan'), 5);
    expect(ids(board.top)).toEqual(['bea', 'gus', 'eva', 'cyr']);
    expect(board.viewer).toEqual({ playerId: 'dan', value: 1, rank: 7 });
  });

  it('shows a viewer tied with the last places at that shared place', () => {
    const tied = [
      score('ada', 3),
      score('bea', 9),
      score('cyr', 5),
      score('dan', 3),
      score('eva', 7),
      score('fil', 3),
    ];
    const board = rankLeaderboard(tied, PlayerId('fil'), 5);
    expect(ids(board.top)).toEqual(['bea', 'eva', 'cyr', 'ada']);
    expect(board.viewer).toEqual({ playerId: 'fil', value: 3, rank: 4 });
  });

  it('shows only the top when the viewer is not on the board', () => {
    const board = rankLeaderboard(scores, PlayerId('nobody'), 5);
    expect(board.top).toHaveLength(5);
    expect(board.viewer).toBeNull();
  });

  it('shows everyone when there are fewer players than places', () => {
    const board = rankLeaderboard(scores.slice(0, 3), PlayerId('ada'), 5);
    expect(ids(board.top)).toEqual(['bea', 'cyr', 'ada']);
    expect(board.viewer).toBeNull();
  });

  it('is empty with no players', () => {
    expect(rankLeaderboard([], null, 5)).toEqual({ top: [], viewer: null });
  });
});
