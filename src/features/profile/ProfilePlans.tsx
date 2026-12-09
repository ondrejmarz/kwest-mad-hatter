import { useEffect, useState } from 'react';

import { db } from '../../data/firebase';
import { subscribePunishTargetCounts } from '../../data/repositories/rewardBids';
import type { PlayerId } from '../../domain/ids';
import type { Player } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { CoinAmount } from '../../ui/CoinAmount';
import { InviteCard, useInbox } from '../inbox';
import { FactCard, PlayerFactCards, selectPlayerFacts } from '../players';
import {
  useCatalogRewards,
  useMyBids,
  useMyInvites,
  useMyReservation,
  usePurchases,
  useSession,
  useTurnus,
} from '../session';

/** How many of the running round's bids aim a punishment at the player (a public count, spec 8). */
function useTargetCount(playerId: PlayerId, day: number | null): number {
  const { turnus } = useSession();
  const turnusId = turnus?.id ?? null;
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (turnusId === null || day === null) return undefined;
    return subscribePunishTargetCounts(db, turnusId, day, (state) => {
      if (state.status === 'ready') setCount(state.data?.counts[playerId] ?? 0);
    });
  }, [turnusId, day, playerId]);
  return day === null ? 0 : count;
}

/**
 * The inner cards of the profile's own player card (spec 9.1): the running round first, the task
 * and the rewards won at the last evaluation (the public cards the roster shows too, via
 * `PlayerFactCards`), with a pair invite for this round under them; then the next round, the
 * SECRET reservation (or the pair invite holding it) and reward bids, and how many bids aim a
 * punishment at the player. The secret ones are readable only on this device, so they live here and
 * never in the roster or a public view.
 */
export function ProfilePlans({ player }: { player: Player }) {
  const { t, locale } = useTranslation();
  const reservationState = useMyReservation();
  const invitesState = useMyInvites();
  const bidsState = useMyBids();
  const rewardsState = useCatalogRewards();
  const purchasesState = usePurchases();
  const turnusState = useTurnus();
  const { active, leaveInviterIds } = useInbox();
  const currentDay =
    turnusState.status === 'ready' && turnusState.data ? turnusState.data.currentDay : null;
  const targetCount = useTargetCount(player.id, currentDay);

  const { won, targetedBy } =
    purchasesState.status === 'ready'
      ? selectPlayerFacts(purchasesState.data, player.id, currentDay)
      : { won: [], targetedBy: [] };

  const ownReservation = reservationState.status === 'ready' ? reservationState.data : null;
  // A pair/group the player accepted counts as their reservation too, so both members see it.
  const acceptedInvite =
    invitesState.status === 'ready'
      ? (invitesState.data.find((invite) => invite.responses[player.id] === 'accepted') ?? null)
      : null;
  const myReservation = ownReservation ?? acceptedInvite;
  // A pair holds the reservation as an invite, with its answer and the way to call it off.
  const pairReservation = active.find((entry) => entry.kind === 'reservation');
  const pairPicks = active.filter((entry) => entry.kind === 'today');
  const myBids = bidsState.status === 'ready' ? bidsState.data : [];
  const rewardName = (rewardId: string): string | null => {
    if (rewardsState.status !== 'ready') return null;
    const reward = rewardsState.data.find((candidate) => candidate.id === rewardId);
    return reward !== undefined ? localize(reward.name, locale) : null;
  };

  return (
    <>
      <PlayerFactCards player={player} won={won} targetedBy={targetedBy} />
      {pairPicks.map((entry) => (
        <InviteCard key={entry.key} entry={entry} frame="inner" leaveInviterIds={leaveInviterIds} />
      ))}

      {pairReservation !== undefined ? (
        <InviteCard entry={pairReservation} frame="inner" leaveInviterIds={leaveInviterIds} />
      ) : (
        <FactCard title={t('players.myReservation')}>
          <p className="text-content">
            {myReservation !== null
              ? localize(myReservation.taskName, locale)
              : t('players.noReservation')}
          </p>
        </FactCard>
      )}

      {myBids.length > 0 && (
        <FactCard title={t('players.myBid')}>
          <div className="flex flex-col gap-1">
            {myBids.map((bid) => {
              const name = rewardName(bid.rewardId);
              return (
                <p key={bid.rewardId} className="flex items-center gap-2 text-content">
                  {name !== null && <span>{name}</span>}
                  <CoinAmount amount={bid.amount} />
                </p>
              );
            })}
          </div>
        </FactCard>
      )}

      {targetCount > 0 && (
        <FactCard title={t('profile.targeted')}>
          <p className="text-content">{t('profile.targetedText', { count: targetCount })}</p>
        </FactCard>
      )}
    </>
  );
}
