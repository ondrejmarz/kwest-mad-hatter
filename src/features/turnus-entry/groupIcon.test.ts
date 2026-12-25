import { describe, expect, it } from 'vitest';

import { groupIcon } from './groupIcon';

describe('groupIcon', () => {
  it('shows the way in to a member of the current generation', () => {
    expect(groupIcon('member')).toBe('login');
  });

  it('locks a group the device never joined or was signed out of by a code reset', () => {
    expect(groupIcon('none')).toBe('lock');
    expect(groupIcon('stale')).toBe('lock');
  });

  it('locks a group whose membership is not known yet or could not be read', () => {
    expect(groupIcon(undefined)).toBe('lock');
  });
});
