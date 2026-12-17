import type { PreviewAuction } from '../../../domain/rollover';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { CoinAmount } from '../../../ui/CoinAmount';

/**
 * Step 2 of the evaluation: each reward someone bid on, with who takes it and what they pay, or
 * that it stays unsold. Nothing to decide here; it is there to be checked.
 */
export function AuctionStep({ auctions }: { auctions: readonly PreviewAuction[] }) {
  const { t, locale } = useTranslation();
  return (
    <section>
      <h3 className="pb-2 text-sm font-medium text-content">{t('eval.auctionsTitle')}</h3>
      {auctions.length === 0 ? (
        <p className="border-t border-border py-2 text-sm text-content-muted">{t('eval.noBids')}</p>
      ) : (
        <ul>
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
      )}
    </section>
  );
}
