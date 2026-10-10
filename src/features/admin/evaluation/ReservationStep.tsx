import { useTranslation } from '../../../i18n/LocaleProvider';
import { cx } from '../../../lib/cx';
import { CoinAmount } from '../../../ui/CoinAmount';

import type { ReservationRow } from './reservationRows';

/**
 * Step 3 of the evaluation: everyone's final balance next to what became of their reservation for
 * the next round, smallest balance first, so the poorer rule can be seen at work. Nothing to
 * decide here either; finishing writes it all.
 */
export function ReservationStep({ rows, day }: { rows: readonly ReservationRow[]; day: number }) {
  const { t } = useTranslation();
  return (
    <section>
      <h3 className="text-sm font-medium text-content">{t('eval.reservationsTitle', { day })}</h3>
      <p className="pb-2 text-xs text-content-muted">{t('eval.reservationsHint')}</p>
      <ul>
        {rows.map((row) => (
          <li
            key={row.playerId}
            className="flex items-start gap-2 border-t border-border py-2 text-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="text-content">{row.name}</p>
              {row.reservation === null ? (
                <p className="text-xs text-content-muted">{t('eval.noReservation')}</p>
              ) : (
                <p className={cx('text-xs', row.reservation.won ? 'text-success' : 'text-danger')}>
                  {row.reservation.won ? '✓' : '✗'} {row.reservation.taskName}
                </p>
              )}
              {row.notes.map((note) => (
                <p key={note} className="text-xs text-content-muted">
                  {note}
                </p>
              ))}
            </div>
            <CoinAmount amount={row.balance} className="shrink-0" />
          </li>
        ))}
      </ul>
    </section>
  );
}
