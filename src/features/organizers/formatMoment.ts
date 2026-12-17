import type { Locale } from '../../i18n/translate';

/** When an organizer joined or an invite runs out, as the reader's locale writes it. */
export function formatMoment(millis: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(millis));
}
