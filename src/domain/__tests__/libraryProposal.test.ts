import { describe, expect, it } from 'vitest';

import {
  canProposeToLibrary,
  findSimilarNames,
  type LibraryProposal,
  libraryStateOf,
} from '../libraryProposal';

import { loc } from './fixtures';

const proposal = (over: Partial<LibraryProposal> = {}): LibraryProposal =>
  ({
    id: 'lp1',
    kind: 'reward',
    item: {
      name: loc('Zmrzlina'),
      description: loc(''),
      categories: [],
      price: 100,
      form: 'reward',
      minTargets: 0,
      maxTargets: 0,
    },
    turnusId: 'demo',
    turnusName: 'Demo',
    itemId: 'r1',
    proposedByName: null,
    proposedBy: null,
    status: 'pending',
    ownerNote: '',
    createdAt: 1,
    ...over,
  }) as LibraryProposal;

describe('libraryStateOf', () => {
  const own = { id: 'r1', origin: 'group' } as const;

  it('says a copy is in the library already', () => {
    expect(libraryStateOf({ id: 'r1', origin: 'library' }, [proposal()])).toEqual({
      status: 'library',
    });
  });

  it('says an item never sent is not proposed', () => {
    expect(libraryStateOf(own, [proposal({ itemId: 'r2' })])).toEqual({ status: 'none' });
  });

  it('follows the latest proposal for the item', () => {
    const rejected = proposal({
      id: 'a',
      status: 'rejected',
      ownerNote: 'Duplicita',
      createdAt: 1,
    });
    const pending = proposal({ id: 'b', status: 'pending', createdAt: 2 });
    expect(libraryStateOf(own, [rejected])).toEqual({ status: 'rejected', note: 'Duplicita' });
    expect(libraryStateOf(own, [pending, rejected])).toEqual({ status: 'proposed' });
    expect(libraryStateOf(own, [rejected, pending])).toEqual({ status: 'proposed' });
    expect(libraryStateOf(own, [proposal({ status: 'approved' })])).toEqual({ status: 'library' });
  });

  it('lets an item go again only once it is not waiting', () => {
    expect(canProposeToLibrary({ status: 'none' })).toBe(true);
    expect(canProposeToLibrary({ status: 'rejected', note: '' })).toBe(true);
    expect(canProposeToLibrary({ status: 'proposed' })).toBe(false);
    expect(canProposeToLibrary({ status: 'library' })).toBe(false);
  });
});

describe('findSimilarNames', () => {
  const items = [
    { id: 'a', name: loc('Zmrzlina', 'Ice cream', 'Eis') },
    { id: 'b', name: { cs: 'Dřepy', en: '', de: '' } },
    { id: 'c', name: loc('Úklid stanu', 'Tidy the tent', 'Zelt aufräumen') },
  ];

  it('matches in any language, case and accents aside', () => {
    expect(findSimilarNames({ cs: '', en: 'ICE  CREAM', de: '' }, items).map((i) => i.id)).toEqual([
      'a',
    ]);
    expect(findSimilarNames({ cs: 'drepy', en: '', de: '' }, items).map((i) => i.id)).toEqual([
      'b',
    ]);
  });

  it('matches a name inside another once it is long enough', () => {
    expect(findSimilarNames({ cs: 'úklid', en: '', de: '' }, items).map((i) => i.id)).toEqual([
      'c',
    ]);
    expect(findSimilarNames({ cs: 'Eis', en: '', de: 'Eiszeit' }, items).map((i) => i.id)).toEqual([
      'a',
    ]);
    expect(findSimilarNames({ cs: 'Zm', en: '', de: '' }, items)).toEqual([]);
  });

  it('finds nothing for a blank name', () => {
    expect(findSimilarNames({ cs: ' ', en: '', de: '' }, items)).toEqual([]);
  });
});
