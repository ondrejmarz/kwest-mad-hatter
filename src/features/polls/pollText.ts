import type { DomainError } from '../../domain/errors';
import type { Locale, TranslationKey, TranslationParams } from '../../i18n/translate';

/**
 * The message a failed poll action shows: each mistake the organizer can make in the form
 * and each reason a vote can be refused gets its own sentence; anything else is the generic error.
 */
export function pollErrorMessage(error: DomainError): {
  readonly key: TranslationKey;
  readonly params?: TranslationParams;
} {
  switch (error.code) {
    case 'POLL_TITLE_REQUIRED':
      return { key: 'polls.errors.titleRequired' };
    case 'POLL_TOO_FEW_OPTIONS':
      return { key: 'polls.errors.tooFewOptions', params: { min: error.min } };
    case 'POLL_TOO_MANY_OPTIONS':
      return { key: 'polls.errors.tooManyOptions', params: { max: error.max } };
    case 'POLL_DUPLICATE_OPTION':
      return { key: 'polls.errors.duplicateOption', params: { option: error.option } };
    case 'POLL_DEADLINE_PAST':
      return { key: 'polls.errors.deadlinePast' };
    case 'POLL_HAS_VOTES':
      return { key: 'polls.errors.hasVotes' };
    case 'POLL_CLOSED':
      return { key: 'polls.errors.closed' };
    case 'POLL_CHOICE_REQUIRED':
      return { key: 'polls.pickOne' };
    case 'POLL_SINGLE_CHOICE':
      return { key: 'polls.errors.singleChoice' };
    case 'POLL_INVALID_CHOICE':
      return { key: 'polls.errors.invalidChoice' };
    case 'REQUIRES_ONLINE':
      return { key: 'entry.offline' };
    default:
      return { key: 'common.somethingWrong' };
  }
}

/** A deadline or an end as the reader's locale writes it: short weekday, date and time. */
export function formatPollDate(millis: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(millis));
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** Millis as the value of a `datetime-local` input, in the device's time zone. */
export function toDateTimeInput(millis: number | null): string {
  if (millis === null) return '';
  const date = new Date(millis);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A `datetime-local` value back to millis; empty or unreadable means no deadline. */
export function fromDateTimeInput(value: string): number | null {
  if (value === '') return null;
  const millis = new Date(value).getTime();
  return Number.isNaN(millis) ? null : millis;
}
