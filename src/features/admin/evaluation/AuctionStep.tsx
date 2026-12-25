import type { PreviewAuction } from '../../../domain/rollover';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { Card } from '../../../ui/Card';
import { CoinAmount } from '../../../ui/CoinAmount';
import { EmptyState } from '../../../ui/EmptyState';
import { Section } from '../../../ui/Section';

/**
 * Step 2 of the evaluation: each reward someone bid on, with who takes it and what they pay, or
 * that it stays unsold. Nothing to decide here; it is there to be checked.
 */
export function AuctionStep({ auctions }: { auctions: readonly PreviewAuction[] }) {
  const { t, locale } = useTranslation();
  return (
    <Section title={t('eval.auctionsTitle')}>
      {auctions.length === 0 ? (
        <EmptyState title={t('eval.noBids')} />
      ) : (
        <Card>
          <ul className="-my-2 [&>li:first-child]:border-t-0">
            {auctions.map(({ rewardId, rewardName, winner }) => (
              <li
                key={rewardId}
                className="flex items-start gap-2 border-t border-border py-2 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-content">{localize(rewardName, locale)}</span>
                  <span className="block text-xs text-content-muted">
                    {winner !== null ? winner.playerName : t('eval.unsold')}
                  </span>
                </span>
                {winner !== null && (
                  <CoinAmount amount={-winner.amount} signed className="shrink-0" />
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Section>
  );
}
