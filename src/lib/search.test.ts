import { describe, expect, it } from 'vitest';

import { foldForSearch, matchesQuery } from './search';

describe('search', () => {
  it('folds accents, case and spaces', () => {
    expect(foldForSearch('  Noční   HRA ')).toBe('nocni hra');
  });

  it('finds every word somewhere in the texts', () => {
    expect(matchesQuery(['Dřepy', 'Udělej 20 dřepů.'], 'drepy')).toBe(true);
    expect(matchesQuery(['Noční hra', 'Venku'], 'hra venku')).toBe(true);
    expect(matchesQuery(['Noční hra'], 'den')).toBe(false);
  });

  it('lets an empty query through', () => {
    expect(matchesQuery(['cokoli'], '   ')).toBe(true);
  });
});
