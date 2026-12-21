import { describe, expect, it } from 'vitest';

import {
  DEFAULT_GROUP_SETTINGS,
  type GroupDraft,
  groupSettingsOf,
  isValidSlug,
  MAX_GROUP_NAME_LENGTH,
  MAX_SLUG_LENGTH,
  newGroup,
  normalizeGroupCode,
  slugify,
  validateGroupCode,
  validateGroupDraft,
  validateGroupSettings,
} from '../group';

const draft = (overrides: Partial<GroupDraft> = {}): GroupDraft => ({
  name: 'Letní tábor 2027',
  slug: 'letni-tabor-2027',
  playerCode: 'TABOR27',
  settings: DEFAULT_GROUP_SETTINGS,
  ...overrides,
});

it('starts terms at version one and omits blank terms', () => {
  const setup = { copyFrom: null, taskIds: [], rewardIds: [] };
  for (const terms of ['  ', ' First ']) {
    const checked = validateGroupDraft(draft({ terms }), []);
    if (!checked.ok) throw new Error('Invalid draft');
    const group = newGroup(checked.value, setup);
    expect(group.terms).toBe(terms.trim() || undefined);
    expect(group.termsVersion).toBe(terms.trim() ? 1 : undefined);
  }
});

describe('slugify', () => {
  it('drops diacritics, lowers the case and joins words with dashes', () => {
    expect(slugify('Letní tábor 2027')).toBe('letni-tabor-2027');
    expect(slugify('Žluťoučký kůň: Úpěl!')).toBe('zlutoucky-kun-upel');
  });

  it('trims dashes at both ends and collapses runs', () => {
    expect(slugify('  --Vánoce -- 26 ?? ')).toBe('vanoce-26');
    expect(slugify('!!!')).toBe('');
  });

  it('caps the length without leaving a dash at the end', () => {
    const slug = slugify(`${'a'.repeat(MAX_SLUG_LENGTH - 1)} bcd`);
    expect(slug).toBe('a'.repeat(MAX_SLUG_LENGTH - 1));
    expect(slug.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH);
  });
});

describe('isValidSlug', () => {
  it('accepts lower-case words joined by single dashes', () => {
    expect(isValidSlug('tabor-2027')).toBe(true);
    expect(isValidSlug('demo')).toBe(true);
  });

  it('rejects capitals, spaces, doubled or edge dashes, and over-long slugs', () => {
    expect(isValidSlug('Tabor')).toBe(false);
    expect(isValidSlug('ta bor')).toBe(false);
    expect(isValidSlug('ta--bor')).toBe(false);
    expect(isValidSlug('-tabor')).toBe(false);
    expect(isValidSlug('')).toBe(false);
    expect(isValidSlug('a'.repeat(MAX_SLUG_LENGTH + 1))).toBe(false);
  });
});

describe('validateGroupCode', () => {
  it('normalizes to capitals without surrounding spaces', () => {
    expect(normalizeGroupCode('  tabor7 ')).toBe('TABOR7');
    expect(validateGroupCode(' ab12 ')).toEqual({ ok: true, value: 'AB12' });
  });

  it('needs at least four characters', () => {
    expect(validateGroupCode('abc')).toEqual({
      ok: false,
      error: { code: 'GROUP_CODE_TOO_SHORT', min: 4 },
    });
  });

  it('allows only letters and digits', () => {
    expect(validateGroupCode('TA-BOR')).toEqual({
      ok: false,
      error: { code: 'GROUP_CODE_INVALID' },
    });
    expect(validateGroupCode('ŽLUŤ')).toEqual({ ok: false, error: { code: 'GROUP_CODE_INVALID' } });
  });
});

describe('validateGroupSettings', () => {
  it('accepts the defaults', () => {
    expect(validateGroupSettings(DEFAULT_GROUP_SETTINGS)).toEqual({
      ok: true,
      value: DEFAULT_GROUP_SETTINGS,
    });
  });

  it('rejects a negative, fractional or missing number', () => {
    const invalid = { ok: false, error: { code: 'GROUP_SETTINGS_INVALID' } };
    expect(validateGroupSettings({ ...DEFAULT_GROUP_SETTINGS, failPenalty: -1 })).toEqual(invalid);
    expect(validateGroupSettings({ ...DEFAULT_GROUP_SETTINGS, startingCoins: 2.5 })).toEqual(
      invalid,
    );
    expect(validateGroupSettings({ ...DEFAULT_GROUP_SETTINGS, noPickPenalty: Number.NaN })).toEqual(
      invalid,
    );
  });
});

describe('validateGroupDraft', () => {
  it('returns the draft trimmed and normalized', () => {
    const result = validateGroupDraft(
      draft({ name: '  Letní tábor 2027 ', slug: ' letni-tabor-2027 ', playerCode: 'tabor27' }),
      ['demo'],
    );
    expect(result).toEqual({ ok: true, value: draft() });
  });

  it('needs a name, and not an endless one', () => {
    expect(validateGroupDraft(draft({ name: '   ' }), [])).toEqual({
      ok: false,
      error: { code: 'GROUP_NAME_REQUIRED' },
    });
    expect(validateGroupDraft(draft({ name: 'x'.repeat(MAX_GROUP_NAME_LENGTH + 1) }), [])).toEqual({
      ok: false,
      error: { code: 'GROUP_NAME_TOO_LONG', max: MAX_GROUP_NAME_LENGTH },
    });
  });

  it('needs a well-formed slug nobody has taken', () => {
    expect(validateGroupDraft(draft({ slug: 'Letní' }), [])).toEqual({
      ok: false,
      error: { code: 'GROUP_SLUG_INVALID' },
    });
    expect(validateGroupDraft(draft(), ['letni-tabor-2027'])).toEqual({
      ok: false,
      error: { code: 'GROUP_SLUG_TAKEN' },
    });
  });

  it('passes on a bad code or bad settings', () => {
    expect(validateGroupDraft(draft({ playerCode: 'ab' }), [])).toEqual({
      ok: false,
      error: { code: 'GROUP_CODE_TOO_SHORT', min: 4 },
    });
    expect(
      validateGroupDraft(draft({ settings: { ...DEFAULT_GROUP_SETTINGS, failPenalty: -5 } }), []),
    ).toEqual({ ok: false, error: { code: 'GROUP_SETTINGS_INVALID' } });
  });
});

describe('groupSettingsOf', () => {
  it("takes only the settings out of another group's document", () => {
    const other = { ...DEFAULT_GROUP_SETTINGS, startingCoins: 7, name: 'Jiná', currentDay: 9 };
    expect(groupSettingsOf(other)).toEqual({ ...DEFAULT_GROUP_SETTINGS, startingCoins: 7 });
  });
});

describe('newGroup', () => {
  it('starts hidden, at the first round, with nothing open and no generation moved on', () => {
    const setup = { copyFrom: null, taskIds: ['task-1'], rewardIds: [] };
    expect(newGroup(draft(), setup)).toEqual({
      name: 'Letní tábor 2027',
      slug: 'letni-tabor-2027',
      ...DEFAULT_GROUP_SETTINGS,
      archived: true,
      currentDay: 1,
      dayLocked: false,
      memberEpoch: 0,
      nextDayCategories: [],
      currentDayCategories: [],
      setup,
    });
  });
});
