import { type FormEvent, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { toTurnusSettings } from '../../../data/schemas/turnus';
import { bidReward } from '../../../data/transactions/bidReward';
import { cancelBid } from '../../../data/transactions/cancelBid';
import type { PlayerId } from '../../../domain/ids';
import type { Player, Reward, RewardBid, TurnusSettings } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { ChoicePills } from '../../../ui/ChoicePills';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { TextInput } from '../../../ui/TextInput';
import { useGoBack } from '../../../ui/useGoBack';
import { useCatalogRewards, useMyBids, useMyPlayer, usePlayers, useTurnus } from '../../session';
import { bidOptions } from '../bidOptions';
import { RewardHeader } from '../components/RewardHeader';
import { useRewardCounts } from '../useRewardCounts';

const BACK = '/rewards';

/**
 * "Přihodit" (`/rewards/:rewardId/bid`): a bid in the round's hidden auction (spec 8), or a change
 * or withdrawal of the own one. A device with no character, or a reward that is gone, goes back to
 * the list.
 */
export function RewardBidScreen() {
  const { t } = useTranslation();
  const { rewardId } = useParams();
  const rewardsState = useCatalogRewards();
  const turnusState = useTurnus();
  const playersState = usePlayers();
  const bidsState = useMyBids();
  const myPlayer = useMyPlayer();
  const turnus = turnusState.status === 'ready' ? turnusState.data : null;
  const { counts, targetCounts } = useRewardCounts(turnus?.id ?? null, turnus?.currentDay ?? null);

  const reward =
    rewardsState.status === 'ready'
      ? (rewardsState.data.find((candidate) => candidate.id === rewardId) ?? null)
      : null;
  const loading =
    rewardsState.status === 'loading' ||
    turnusState.status === 'loading' ||
    playersState.status === 'loading' ||
    bidsState.status === 'loading';
  const myBids = bidsState.status === 'ready' ? bidsState.data : [];
  const bid = myBids.find((candidate) => candidate.rewardId === rewardId) ?? null;
  const ready = reward !== null && turnus !== null && myPlayer !== null;
  if (!loading && !ready) return <Navigate to={BACK} replace />;

  return (
    <SubScreen
      title={t(bid !== null ? 'rewards.changeBid' : 'rewards.placeBid')}
      backTo={BACK}
      loading={!ready}
    >
      {ready && (
        <Card>
          <RewardHeader reward={reward} interested={counts[reward.id] ?? 0} />
          <BidForm
            reward={reward}
            myPlayer={myPlayer}
            settings={toTurnusSettings(turnus)}
            bid={bid}
            activeBidCount={myBids.length}
            targetCounts={targetCounts}
            candidates={
              playersState.status === 'ready'
                ? playersState.data.filter(
                    (player) => player.status === 'approved' && player.id !== myPlayer.id,
                  )
                : []
            }
            turnusId={turnus.id}
          />
        </Card>
      )}
    </SubScreen>
  );
}

/**
 * The bid itself (spec 8). A bid must be at least the reward's price, the starting bid, and can be
 * raised; only the number of interested players is shown, never who or how much. The winner is
 * decided and charged at evaluation. Once the admin locks the round the auction is frozen: no new
 * bids, no changes, no withdrawals.
 */
function BidForm({
  reward,
  myPlayer,
  settings,
  bid,
  activeBidCount,
  targetCounts,
  candidates,
  turnusId,
}: {
  reward: Reward;
  myPlayer: Player;
  settings: TurnusSettings;
  bid: RewardBid | null;
  /** How many rewards this player already has an active bid on, which caps new bids (spec 8). */
  activeBidCount: number;
  /** Live public tally of how many current bids aim at each player id (spec 8). */
  targetCounts: Readonly<Record<string, number>>;
  candidates: readonly Player[];
  turnusId: string;
}) {
  const { t } = useTranslation();
  const goBack = useGoBack(BACK);
  const options = bidOptions(reward, bid, activeBidCount, settings);
  const { mine } = options;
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
    if (result.ok) goBack();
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
    if (result.ok) goBack();
    else if (result.error.code === 'TARGET_AT_PUNISH_LIMIT') setError(t('rewards.targetUsed'));
    else setError(t('entry.offline'));
  };

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
      {options.reason !== null ? (
        <p className="text-sm text-content-muted">
          {t(options.reason, { max: settings.maxActiveRewardsPerPlayer })}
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
      {options.canWithdraw && (
        <Button variant="danger" disabled={busy} onClick={() => void withdraw()}>
          {t('rewards.cancelBid')}
        </Button>
      )}

      <FormError message={error} />
    </div>
  );
}
