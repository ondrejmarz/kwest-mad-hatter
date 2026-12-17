import type { PurchaseDoc } from '../../data/schemas/purchase';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { csCollator } from '../../lib/collator';
import { Section } from '../../ui/Section';
import { usePurchases, useTurnus } from '../session';

/**
 * "Kdo co získal" on the board: the rewards won at the last evaluation, which hold for the running
 * round, by winner, with whom a punishment hits. Winners and targets are public once evaluated.
 * Nothing won, nothing shown.
 */
export function WhoWonWhat() {
  const { t, locale } = useTranslation();
  const turnusState = useTurnus();
  const purchasesState = usePurchases();
  const currentDay =
    turnusState.status === 'ready' && turnusState.data !== null
      ? turnusState.data.currentDay
      : null;
  if (currentDay === null || purchasesState.status !== 'ready') return null;

  const won = purchasesState.data
    .filter((purchase) => !purchase.refunded && purchase.day === currentDay - 1)
    .sort((a, b) => csCollator.compare(a.buyerName, b.buyerName));
  if (won.length === 0) return null;

  // One row per winner: a player may win several rewards in one evaluation.
  const byBuyer = new Map<string, PurchaseDoc[]>();
  for (const purchase of won) {
    byBuyer.set(purchase.buyerId, [...(byBuyer.get(purchase.buyerId) ?? []), purchase]);
  }

  return (
    <Section title={t('board.whoWonWhat')}>
      <ul className="divide-y divide-border rounded-card border border-border bg-surface-raised px-4">
        {[...byBuyer.entries()].map(([buyerId, purchases]) => (
          <li key={buyerId} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0 text-content">{purchases[0]?.buyerName}</span>
            <span className="flex max-w-[60%] flex-col items-end gap-1.5 text-right">
              {purchases.map((purchase) => (
                <span key={purchase.id} className="flex flex-col items-end">
                  <span className="text-content-muted">
                    {localize(purchase.rewardName, locale)}
                  </span>
                  {purchase.form === 'punish_someone' && purchase.targetNames.length > 0 && (
                    <span className="text-xs text-danger">
                      {t('players.targetIs', { names: purchase.targetNames.join(', ') })}
                    </span>
                  )}
                  {purchase.form === 'punish_all' && (
                    <span className="text-xs text-danger">{t('players.targetAll')}</span>
                  )}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
