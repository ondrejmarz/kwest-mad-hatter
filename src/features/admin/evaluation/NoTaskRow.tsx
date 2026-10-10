import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { CoinAmount } from '../../../ui/CoinAmount';

/** A player without a task, in the completion step: nothing to tick, only the penalty for it. */
export function NoTaskRow({ player, delta }: { player: Player; delta: number }) {
  const { t } = useTranslation();
  return (
    <li className="flex items-start gap-2 border-t border-border py-2 text-sm text-content-muted">
      {/* A short bar where the box would be, so the row reads as nothing to tick. */}
      <span aria-hidden="true" className="flex h-5 w-4 shrink-0 items-center justify-center">
        <span className="h-0.5 w-2.5 rounded-full bg-current" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block">{player.name}</span>
        <span className="block text-xs">{t('eval.noTask')}</span>
      </span>
      {delta !== 0 && <CoinAmount amount={delta} signed className="shrink-0" />}
    </li>
  );
}
