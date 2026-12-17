import { describe, expect, it } from 'vitest';

import { PlayerId } from '../ids';
import { isNameTaken } from '../playerName';

const players = [
  { id: PlayerId('p1'), name: 'Adam' },
  { id: PlayerId('p2'), name: 'Bára ' },
];

describe('isNameTaken', () => {
  it('finds a name another character has, ignoring case, accents and surrounding spaces', () => {
    expect(isNameTaken('adam', players)).toBe(true);
    expect(isNameTaken('  ÁDAM ', players)).toBe(true);
    expect(isNameTaken('Bara', players)).toBe(true);
  });

  it('lets a new name through', () => {
    expect(isNameTaken('Cyril', players)).toBe(false);
    expect(isNameTaken('Adéla', players)).toBe(false);
  });

  it('leaves out the character being renamed, so it may keep its name or change its case', () => {
    expect(isNameTaken('ADAM', players, 'p1')).toBe(false);
    expect(isNameTaken('bára', players, 'p1')).toBe(true);
  });
});
