import { useTranslation } from '../../../i18n/LocaleProvider';
import { formatItems } from '../../../i18n/plurals';

import type { UpdateRow } from './libraryUpdates';

/**
 * What the organizer should know before taking updates (spec 4): how many items change, that the
 * group's own edits of some would be overwritten, and how many reservations for the next round
 * would be judged by the new version. A player doing a task right now keeps what they took.
 */
export function UpdateNotes({ rows }: { rows: readonly UpdateRow[] }) {
  const { t, locale } = useTranslation();
  const tasks = rows.filter((row) => row.kind === 'task').length;
  const rewards = rows.length - tasks;
  const modified = rows.filter((row) => row.modified).length;
  const reservations = rows.reduce((sum, row) => sum + row.reservations, 0);
  return (
    <>
      {rows.length > 1 && (
        <p>
          {t('library.takeAllBody', {
            tasks: formatItems(locale, tasks, 'tasks'),
            rewards: formatItems(locale, rewards, 'rewards'),
          })}
        </p>
      )}
      {modified > 0 && (
        <p className="text-warning">
          {rows.length > 1
            ? t('library.modifiedSome', { count: modified })
            : t(rows[0]?.restore === true ? 'library.restoreWarning' : 'library.modifiedWarning')}
        </p>
      )}
      {rows.length === 1 && rows[0]?.restore === true && rows[0].changes.length === 0 && (
        <p>{t('library.restoreSame')}</p>
      )}
      {tasks > 0 && (
        <p>
          {reservations > 0
            ? t('library.reservations', { count: reservations })
            : t('library.noReservations')}
        </p>
      )}
    </>
  );
}
