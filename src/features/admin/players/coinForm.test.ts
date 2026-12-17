import { describe, expect, it } from 'vitest';

import type { DomainError } from '../../../domain/errors';
import { translate } from '../../../i18n/translate';

import {
  cleanAmount,
  EMPTY_COIN_FORM,
  parseAmount,
  readCoinForm,
  readDelta,
  runCoinChange,
  submitLabel,
} from './coinForm';

const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
  translate('cs', key, params);

describe('the amount field', () => {
  it('keeps only digits, six at most', () => {
    expect(cleanAmount('-50')).toBe('50');
    expect(cleanAmount('1 000')).toBe('1000');
    expect(cleanAmount('12345678')).toBe('123456');
  });

  it('reads a whole number above zero and nothing else', () => {
    expect(parseAmount('50')).toBe(50);
    expect(parseAmount(' 50 ')).toBe(50);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('5a')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
  });
});

describe('readDelta', () => {
  it('signs the amount by the direction, with or without a reason', () => {
    expect(readDelta({ direction: 'add', amount: '40', reason: '' })).toBe(40);
    expect(readDelta({ direction: 'remove', amount: '40', reason: '' })).toBe(-40);
    expect(readDelta({ direction: 'remove', amount: '', reason: 'Pokuta' })).toBeNull();
  });
});

describe('readCoinForm', () => {
  it('signs the amount by the direction and trims the reason', () => {
    expect(readCoinForm({ direction: 'add', amount: '50', reason: ' Bonus ' })).toEqual({
      delta: 50,
      note: 'Bonus',
    });
    expect(readCoinForm({ direction: 'remove', amount: '30', reason: 'Pokuta' })).toEqual({
      delta: -30,
      note: 'Pokuta',
    });
  });

  it('is incomplete without an amount or a reason', () => {
    expect(readCoinForm(EMPTY_COIN_FORM)).toBeNull();
    expect(readCoinForm({ direction: 'add', amount: '50', reason: '  ' })).toBeNull();
    expect(readCoinForm({ direction: 'add', amount: '', reason: 'Bonus' })).toBeNull();
  });
});

describe('submitLabel', () => {
  it('names the change with the right form of the word', () => {
    const label = (direction: 'add' | 'remove', amount: string) =>
      submitLabel({ direction, amount, reason: '' }, t, 'cs');
    expect(label('add', '50')).toBe('Přidat 50 mincí');
    expect(label('remove', '30')).toBe('Odebrat 30 mincí');
    expect(label('add', '1')).toBe('Přidat 1 minci');
    expect(label('remove', '3')).toBe('Odebrat 3 mince');
    expect(label('add', '')).toBe('Přidat');
    expect(label('remove', '')).toBe('Odebrat');
  });
});

describe('runCoinChange', () => {
  it('is null once the change went through', async () => {
    expect(await runCoinChange(async () => ({ ok: true, value: undefined }), t)).toBeNull();
  });

  it('says why it failed', async () => {
    const fail = (error: DomainError) => runCoinChange(async () => ({ ok: false, error }), t);
    expect(await fail({ code: 'REQUIRES_ONLINE' })).toBe('Mince jde měnit jen s připojením.');
    expect(await fail({ code: 'TOO_MANY_PLAYERS', max: 250 })).toBe(
      'Najednou jde nejvýš 250 hráčů.',
    );
    expect(await fail({ code: 'DAY_LOCKED' })).toBe('Aplikace narazila na chybu.');
    expect(
      await runCoinChange(async () => {
        throw new Error('permission-denied');
      }, t),
    ).toBe('Aplikace narazila na chybu.');
  });
});
