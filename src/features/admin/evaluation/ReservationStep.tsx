import { useTranslation } from '../../../i18n/LocaleProvider';
import { cx } from '../../../lib/cx';
import { Card } from '../../../ui/Card';
import { CoinAmount } from '../../../ui/CoinAmount';
import { Section } from '../../../ui/Section';

import type { ReservationRow } from './reservationRows';

/**
 * Step 3 of the evaluation: everyone's final balance next to what became of their reservation for
 * the next round, smallest balance first, so the poorer rule can be seen at work. Nothing to
 * decide here either; finishing writes it all.
 */
export function ReservationStep({ rows }: { rows: readonly ReservationRow[] }) {
  const { t } = useTranslation();
  return (
    <Section title={t('eval.reservationsTitle')}>
      <p className="text-sm text-content-muted">{t('eval.reservationsHint')}</p>
      <Card>
        <ul className="-my-2 [&>li:first-child]:border-t-0">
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
                  <p
                    className={cx('text-xs', row.reservation.won ? 'text-success' : 'text-danger')}
                  >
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
      </Card>
    </Section>
  );
}
