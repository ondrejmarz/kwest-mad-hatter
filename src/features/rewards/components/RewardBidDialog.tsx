import { type FormEvent, useState } from 'react';

import { db } from '../../../data/firebase';
import { bidReward } from '../../../data/transactions/bidReward';
import { cancelBid } from '../../../data/transactions/cancelBid';
import type { PlayerId } from '../../../domain/ids';
import type { Player, Reward, RewardBid, TurnusSettings } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { localize } from '../../../i18n/localize';
import { categoryLabel } from '../../../lib/category';
import { Button } from '../../../ui/Button';
import { CardLayout } from '../../../ui/CardLayout';
import { Chip } from '../../../ui/Chip';
import { ChoicePills } from '../../../ui/ChoicePills';
import { CoinAmount } from '../../../ui/CoinAmount';
import { Dialog } from '../../../ui/Dialog';
import { FormError } from '../../../ui/FormError';
import { TextInput } from '../../../ui/TextInput';

/**
 * Tap a reward, bid on it in the day's hidden auction (spec 8). A bid must be at least the reward's
 * price — the starting bid — and can be raised; only the number of interested players is shown,
 * never who or how much. The winner is decided and charged at evaluation. Once the admin locks the
 * day the auction is frozen: no new bids, no changes, no withdrawals.
 */
export function RewardBidDialog({
  reward,
  myPlayer,
  settings,
  bid,
  activeBidCount,
  count,
  targetCounts,
  candidates,
  turnusId,
  onClose,
}: {
  reward: Reward;
  myPlayer: Player;
  settings: TurnusSettings;
  bid: RewardBid | null;
  /** How many rewards this player already has an active bid on — caps new bids (spec 8). */
  activeBidCount: number;
  count: number;
  /** Live public tally of how many current bids aim at each player id (spec 8). */
  targetCounts: Readonly<Record<string, number>>;
  candidates: readonly Player[];
  turnusId: string;
  onClose: () => void;
}) {
  const { t, locale } = useTranslation();
  const mine = bid !== null && bid.rewardId === reward.id;
  // A player may bid on several rewards a day, up to the turnus cap. A new bid is blocked once they
  // are at the cap; an existing bid on this reward can always be raised, re-targeted or withdrawn.
  const atBidLimit = !mine && activeBidCount >= settings.maxActiveRewardsPerPlayer;
  const isPunish = reward.form === 'punish_someone';
  const [amount, setAmount] = useState(String(mine && bid !== null ? bid.amount : reward.price));
  const [targets, setTargets] = useState<readonly PlayerId[]>(
    mine && bid !== null ? bid.targetIds : [],
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The targets are picked from the players listed as pills: one tap for a single target, up to the
  // reward's maximum for several. The label says how many it takes.
  const targetLabel =
    reward.maxTargets === 1
      ? t('rewards.chooseTarget')
      : reward.minTargets === reward.maxTargets
        ? t('rewards.targetCountExact', { count: reward.maxTargets })
        : t('rewards.targetCountHint', { min: reward.minTargets, max: reward.maxTargets });

  // A target is locked once `maxActivePunishesPerPlayer` bids aim at it. This reward's own current
  // bid (if any) is subtracted, so the buyer can re-pick the targets it already holds here without
  // pushing the public tally over the cap.
  const ownSubmitted = bid !== null ? bid.targetIds : [];
  const isLocked = (id: PlayerId): boolean =>
    (targetCounts[id] ?? 0) - (ownSubmitted.includes(id) ? 1 : 0) >=
    settings.maxActivePunishesPerPlayer;

  const withdraw = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await cancelBid(db, turnusId, myPlayer.id, reward.id);
    setBusy(false);
    if (result.ok) onClose();
    else if (result.error.code === 'DAY_LOCKED') setError(t('rewards.bidLocked'));
    else setError(t('entry.offline'));
  };

  const place = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isInteger(value) || value < reward.price) {
      setError(t('rewards.bidTooLow', { min: reward.price }));
      return;
    }
    if (isPunish && (targets.length < reward.minTargets || targets.length > reward.maxTargets)) {
      setError(targetLabel);
      return;
    }
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await bidReward(
      db,
      turnusId,
      myPlayer.id,
      reward.id,
      value,
      isPunish ? targets : [],
    );
    setBusy(false);
    if (result.ok) onClose();
    else if (result.error.code === 'TARGET_AT_PUNISH_LIMIT') setError(t('rewards.targetUsed'));
    else setError(t('entry.offline'));
  };

  return (
    <Dialog open onClose={onClose} ariaLabel={localize(reward.name, locale)}>
      <CardLayout
        title={localize(reward.name, locale)}
        topRight={<CoinAmount amount={reward.price} />}
        chips={
          <>
            <Chip
              tone={
                reward.form === 'reward'
                  ? 'success'
                  : reward.form === 'punish_all'
                    ? 'danger'
                    : 'warning'
              }
            >
              {t(`rewards.forms.${reward.form}`)}
            </Chip>
            {reward.categories.map((category) => (
              <Chip key={category.cs}>{categoryLabel(localize(category, locale))}</Chip>
            ))}
          </>
        }
        {...(reward.description.cs !== ''
          ? { description: localize(reward.description, locale) }
          : {})}
        clampDescription={false}
      />

      <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
        <p className="text-sm text-content-muted">{t('rewards.interest', { count })}</p>

        {settings.dayLocked ? (
          <p className="text-sm text-content-muted">{t('rewards.bidLocked')}</p>
        ) : !reward.active ? (
          <p className="text-sm text-content-muted">{t('rewards.reasonInactive')}</p>
        ) : atBidLimit ? (
          <p className="text-sm text-content-muted">
            {t('rewards.bidLimitReached', { max: settings.maxActiveRewardsPerPlayer })}
          </p>
        ) : (
          <form onSubmit={(event) => void place(event)} className="flex flex-col gap-3">
            <TextInput
              label={t('rewards.bidAmountLabel', { min: reward.price })}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="numeric"
              autoFocus
            />
            {isPunish &&
              (candidates.length === 0 ? (
                <p className="text-sm text-content-muted">{t('rewards.noTargets')}</p>
              ) : (
                <ChoicePills
                  label={targetLabel}
                  {...(candidates.some((player) => isLocked(player.id))
                    ? { hint: t('rewards.targetsLockedHint') }
                    : {})}
                  options={candidates.map((player) => ({
                    id: player.id,
                    label: player.name,
                    blocked: isLocked(player.id),
                  }))}
                  selected={targets}
                  max={reward.maxTargets}
                  onChange={setTargets}
                />
              ))}
            <Button type="submit" disabled={busy || (isPunish && candidates.length === 0)}>
              {mine ? t('rewards.changeBid') : t('rewards.placeBid')}
            </Button>
          </form>
        )}

        {/* A locked round freezes the auction, withdrawals included (spec 8). */}
        {mine && !settings.dayLocked && (
          <Button variant="danger" disabled={busy} onClick={() => void withdraw()}>
            {t('rewards.cancelBid')}
          </Button>
        )}

        <FormError message={error} />
      </div>
    </Dialog>
  );
}
