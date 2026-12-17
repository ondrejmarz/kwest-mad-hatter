import { describe, expect, it } from 'vitest';

import { CODE_ALPHABET } from '../../lib/codeAlphabet';

import { randomCode } from './randomCode';

describe('randomCode', () => {
  it('draws the asked number of characters from the unambiguous alphabet', () => {
    for (let i = 0; i < 50; i += 1) {
      const code = randomCode(8);
      expect(code).toHaveLength(8);
      expect([...code].every((char) => CODE_ALPHABET.includes(char))).toBe(true);
    }
  });

  it('keeps out the look-alike characters', () => {
    expect(CODE_ALPHABET).toHaveLength(32);
    expect(CODE_ALPHABET).not.toMatch(/[01IO]/);
  });
});
