import { describe, expect, it } from 'vitest';

import {
  defaultTargets,
  importedTargets,
  parseGroupSize,
  parseLocalized,
  parseRewards,
  parseTasks,
  parseTsv,
  serializeLocalized,
  splitByName,
} from './importCatalog';

/** Trilingual literal with the import's default: missing translations stay empty (not mirrored). */
const L = (cs: string, en = '', de = ''): { cs: string; en: string; de: string } => ({
  cs,
  en,
  de,
});

describe('parseTasks', () => {
  it('parses trilingual name/description, difficulty, a size range, and trailing tags', () => {
    const tsv =
      'Nosič vody|Water carrier|Wasserträger\tNosíš kbelík|Carry a bucket\t2\t2-3\t💪 Výdrž|Endurance|Ausdauer\tParta\r\n';
    expect(parseTasks(tsv)).toEqual([
      {
        name: L('Nosič vody', 'Water carrier', 'Wasserträger'),
        description: L('Nosíš kbelík', 'Carry a bucket'),
        difficulty: 2,
        minPlayers: 2,
        maxPlayers: 3,
        categories: [L('💪 Výdrž', 'Endurance', 'Ausdauer'), L('Parta')],
      },
    ]);
  });

  it('takes an exact size, clamps difficulty, drops nameless/blank rows', () => {
    const tsv = 'Scénka\tU ohně\t9\t4\tScénka\n\t\t2\t1\tX\n   \n';
    expect(parseTasks(tsv)).toEqual([
      {
        name: L('Scénka'),
        description: L('U ohně'),
        difficulty: 6,
        minPlayers: 4,
        maxPlayers: 4,
        categories: [L('Scénka')],
      },
    ]);
  });

  it('is solo when no size tag is present, all trailing cells are categories', () => {
    expect(parseTasks('Úklid\tZameteš\t3\tPořádek\tVenku\n')).toEqual([
      {
        name: L('Úklid'),
        description: L('Zameteš'),
        difficulty: 3,
        minPlayers: 1,
        maxPlayers: 1,
        categories: [L('Pořádek'), L('Venku')],
      },
    ]);
  });

  it('skips a heading row and reads a difficulty copied as 3,0', () => {
    expect(parseTasks('Název\tPopis\tObtížnost\nÚklid\tZameteš\t3,0\n')).toEqual([
      {
        name: L('Úklid'),
        description: L('Zameteš'),
        difficulty: 3,
        minPlayers: 1,
        maxPlayers: 1,
        categories: [],
      },
    ]);
  });

  it('finds the size tag even after a category', () => {
    expect(parseTasks('Štafeta\tBěh\t4\tSport\t3-5\n')).toEqual([
      {
        name: L('Štafeta'),
        description: L('Běh'),
        difficulty: 4,
        minPlayers: 3,
        maxPlayers: 5,
        categories: [L('Sport')],
      },
    ]);
  });
});

describe('parseGroupSize', () => {
  it('reads solo, exact and range sizes', () => {
    expect(parseGroupSize('')).toEqual({ minPlayers: 1, maxPlayers: 1 });
    expect(parseGroupSize('3')).toEqual({ minPlayers: 3, maxPlayers: 3 });
    expect(parseGroupSize('2-4')).toEqual({ minPlayers: 2, maxPlayers: 4 });
    expect(parseGroupSize('2:4')).toEqual({ minPlayers: 2, maxPlayers: 4 });
  });
});

describe('parseRewards', () => {
  it('maps the Czech forms, parses price, keeps the trilingual name; a reward has no tags', () => {
    // A reward's form is its category — any cell past the form is ignored, never parsed into tags.
    const tsv = 'Dezert|Dessert|Dessert\tNavíc\t150\tOdměna\tJídlo|Food|Essen';
    expect(parseRewards(tsv)).toEqual([
      {
        name: L('Dezert', 'Dessert', 'Dessert'),
        description: L('Navíc'),
        price: 150,
        form: 'reward',
        targets: null,
      },
    ]);
  });

  it('falls back to reward for an unknown form and 0 for a missing price', () => {
    expect(parseRewards('X\td\t\tNěco')).toEqual([
      { name: L('X'), description: L('d'), price: 0, form: 'reward', targets: null },
    ]);
  });

  it('reads the targets of a punishment for someone, as a count or a range', () => {
    const tsv =
      'A\ta\t250\tTrest pro někoho\t3\nB\tb\t100\tTrest pro někoho\t1-2\nC\tc\t50\tTrest pro někoho\n';
    expect(parseRewards(tsv).map((reward) => reward.targets)).toEqual([
      { minTargets: 3, maxTargets: 3 },
      { minTargets: 1, maxTargets: 2 },
      null,
    ]);
  });

  it('ignores targets on a form that takes none', () => {
    expect(parseRewards('A\ta\t250\tTrest pro všechny\t3')[0]?.targets).toBeNull();
  });

  it('knows the form in every language, in any case and as cs|en|de', () => {
    const tsv = [
      'A\ta\t1\tpunish someone',
      'B\tb\t1\tStrafe für alle',
      'C\tc\t1\tTrest pro někoho|Punish someone|Strafe für jemanden',
      'D\td\t1\tBELOHNUNG',
    ].join('\n');
    expect(parseRewards(tsv).map((reward) => reward.form)).toEqual([
      'punish_someone',
      'punish_all',
      'punish_someone',
      'reward',
    ]);
  });

  it('reads a price as a spreadsheet copies it', () => {
    const tsv = 'A\ta\t1 500\tOdměna\nB\tb\t3,0\tOdměna\nC\tc\t-5\tOdměna';
    expect(parseRewards(tsv).map((reward) => reward.price)).toEqual([1500, 3, 0]);
  });

  it('skips a heading row', () => {
    const tsv = 'Název\tPopis\tCena\tForma\tTerče\nA\ta\t250\tOdměna\n';
    expect(parseRewards(tsv).map((reward) => reward.name.cs)).toEqual(['A']);
  });
});

describe('importedTargets', () => {
  const punish = {
    name: L('A'),
    description: L('a'),
    price: 1,
    form: 'punish_someone' as const,
    targets: null,
  };

  it("takes the row's targets first", () => {
    expect(
      importedTargets(
        { ...punish, targets: { minTargets: 2, maxTargets: 3 } },
        { form: 'punish_someone', minTargets: 1, maxTargets: 1 },
      ),
    ).toEqual({ minTargets: 2, maxTargets: 3 });
  });

  it('keeps what an existing punishment has when the row leaves them empty', () => {
    expect(
      importedTargets(punish, { form: 'punish_someone', minTargets: 3, maxTargets: 3 }),
    ).toEqual({ minTargets: 3, maxTargets: 3 });
  });

  it("falls back to the form's default for a new reward or a changed form", () => {
    expect(importedTargets(punish)).toEqual({ minTargets: 1, maxTargets: 1 });
    expect(importedTargets(punish, { form: 'punish_all', minTargets: 0, maxTargets: 0 })).toEqual({
      minTargets: 1,
      maxTargets: 1,
    });
    expect(
      importedTargets(
        { ...punish, form: 'punish_all' },
        { form: 'punish_someone', minTargets: 3, maxTargets: 3 },
      ),
    ).toEqual({ minTargets: 0, maxTargets: 0 });
  });
});

describe('parseTsv', () => {
  it('splits rows and cells and drops blank rows', () => {
    expect(parseTsv('a\tb\r\n\t\n\nc\n')).toEqual([['a', 'b'], ['c']]);
  });

  it('reads a quoted cell with a tab, a line break and doubled quotes', () => {
    expect(parseTsv('"Řekneš ""Salut""\na\tpak"\tx\ny\t"z"')).toEqual([
      ['Řekneš "Salut"\na\tpak', 'x'],
      ['y', 'z'],
    ]);
  });

  it('keeps a quote that only opens a cell as part of its text', () => {
    expect(parseTsv('"Salut" říkáš\tx\n"neukončená\ty')).toEqual([
      ['"Salut" říkáš', 'x'],
      ['"neukončená', 'y'],
    ]);
  });
});

describe('parseLocalized / serializeLocalized', () => {
  it('splits cs|en|de and keeps a stray pipe in the German part', () => {
    expect(parseLocalized('A|B|C|D')).toEqual({ cs: 'A', en: 'B', de: 'C|D' });
    expect(parseLocalized('Solo')).toEqual({ cs: 'Solo', en: '', de: '' });
  });

  it('serializes back, dropping empty translations', () => {
    expect(serializeLocalized(L('Solo'))).toBe('Solo');
    expect(serializeLocalized(L('A', 'B', 'C'))).toBe('A|B|C');
  });
});

describe('defaultTargets', () => {
  it('needs exactly one target only for "punish someone"', () => {
    expect(defaultTargets('punish_someone')).toEqual({ minTargets: 1, maxTargets: 1 });
    expect(defaultTargets('reward')).toEqual({ minTargets: 0, maxTargets: 0 });
    expect(defaultTargets('punish_all')).toEqual({ minTargets: 0, maxTargets: 0 });
  });
});

describe('splitByName', () => {
  it('separates create vs update by the Czech name (spec 10 re-import)', () => {
    const { toCreate, toUpdate } = splitByName(
      [{ name: L('A') }, { name: L('B') }, { name: L('C') }],
      new Set(['B']),
    );
    expect(toCreate.map((x) => x.name.cs)).toEqual(['A', 'C']);
    expect(toUpdate.map((x) => x.name.cs)).toEqual(['B']);
  });
});
