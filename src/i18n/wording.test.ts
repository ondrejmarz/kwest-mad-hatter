import { describe, expect, it } from 'vitest';

import { cs } from './cs';
import { de } from './de';
import { en } from './en';
import { RULES } from './rules/rulesContent';
import { LOCALES } from './translate';

const DICTIONARIES = { cs, en, de } as const;

/** Every text in a dictionary or the rules, with the path it sits at. Keys are not checked. */
function texts(value: unknown, path = ''): readonly (readonly [string, string])[] {
  if (typeof value === 'string') return [[path, value]];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, inner]) =>
    texts(inner, path === '' ? key : `${path}.${key}`),
  );
}

// The code keeps its old words (`isAdmin`, `turnus`); a player reads organizer, group and round.
const CODE_WORDS = /admin|turnus/i;

describe('user-facing wording', () => {
  it.each(LOCALES)('%s: finds texts to check', (locale) => {
    expect(texts(DICTIONARIES[locale]).length).toBeGreaterThan(100);
  });

  it.each(LOCALES)('%s: never says admin or turnus', (locale) => {
    const offending = [...texts(DICTIONARIES[locale]), ...texts(RULES[locale])].filter(([, text]) =>
      CODE_WORDS.test(text),
    );
    expect(offending).toEqual([]);
  });
});
