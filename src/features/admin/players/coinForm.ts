import type { DomainError } from '../../../domain/errors';
import { formatCoins } from '../../../i18n/plurals';
import type { Locale, TranslationKey, TranslationParams } from '../../../i18n/translate';
import type { Result } from '../../../lib/result';

/**
 * The organizer's coin change form (spec 9.4), shared by one player's coins and the bulk change. A
 * minus and a plus before the field carry the sign and the field holds only the amount, a positive
 * whole number: an iOS numeric keypad has no minus key. The reason is required, since the player
 * reads it in their history.
 */
export type CoinDirection = 'add' | 'remove';

export interface CoinFormValue {
  readonly direction: CoinDirection;
  /** What the field holds: digits only. */
  readonly amount: string;
  readonly reason: string;
}

export const EMPTY_COIN_FORM: CoinFormValue = { direction: 'add', amount: '', reason: '' };

/** Six digits are plenty for a camp game and keep a stray paste from writing nonsense. */
const MAX_AMOUNT_DIGITS = 6;

/** Keeps only the digits of what was typed or pasted, at most six of them. */
export function cleanAmount(text: string): string {
  return text.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS);
}

/** The amount in the field when it is a whole number above zero. */
export function parseAmount(text: string): number | null {
  const digits = cleanAmount(text);
  if (digits === '' || digits !== text.trim()) return null;
  const amount = Number(digits);
  return amount > 0 ? amount : null;
}

/** The signed change the form asks for, or null while the amount is missing; for the preview. */
export function readDelta(value: CoinFormValue): number | null {
  const amount = parseAmount(value.amount);
  if (amount === null) return null;
  return value.direction === 'add' ? amount : -amount;
}

/** The signed change and its note, or null while the amount or the reason is missing. */
export function readCoinForm(value: CoinFormValue): { delta: number; note: string } | null {
  const delta = readDelta(value);
  const note = value.reason.trim();
  if (delta === null || note === '') return null;
  return { delta, note };
}

/** What the submit button says it will do: "Přidat 50 mincí", or just the direction without one. */
export function submitLabel(
  value: CoinFormValue,
  t: (key: TranslationKey, params?: TranslationParams) => string,
  locale: Locale,
): string {
  const amount = parseAmount(value.amount);
  const adding = value.direction === 'add';
  if (amount === null) return t(adding ? 'coinAdjust.add' : 'coinAdjust.remove');
  const coins = formatCoins(locale, amount, 'accusative');
  return t(adding ? 'coinAdjust.submitAdd' : 'coinAdjust.submitRemove', { coins });
}

/**
 * Runs a coin transaction and says what went wrong, or null when it went through. Being offline and
 * a too large selection get their own sentence; anything else, a thrown error included, the generic
 * one.
 */
export async function runCoinChange(
  change: () => Promise<Result<void, DomainError>>,
  t: (key: TranslationKey, params?: TranslationParams) => string,
): Promise<string | null> {
  try {
    const result = await change();
    if (result.ok) return null;
    if (result.error.code === 'REQUIRES_ONLINE') return t('coinAdjust.offline');
    if (result.error.code === 'TOO_MANY_PLAYERS') {
      return t('coinAdjust.tooMany', { max: result.error.max });
    }
    return t('common.somethingWrong');
  } catch {
    return t('common.somethingWrong');
  }
}
