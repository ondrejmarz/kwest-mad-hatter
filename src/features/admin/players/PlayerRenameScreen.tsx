import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { deletePlayer } from '../../../data/deletions';
import { db } from '../../../data/firebase';
import { renamePlayer } from '../../../data/playerAdmin';
import { isNameTaken } from '../../../domain/playerName';
import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { DeleteCard } from '../../../ui/DeleteCard';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { TextInput } from '../../../ui/TextInput';
import { useGoBack } from '../../../ui/useGoBack';
import { usePlayers, useRoutePlayer, useSession } from '../../session';

const BACK = '/players';

/**
 * "Upravit postavu" (spec 9.4): the character's name, trimmed, never empty and never one another
 * character of the group already has. A plain write, so it works offline and lands once the device
 * is back. Under the card the organizer deletes a character no device holds.
 */
export function PlayerRenameScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  const { loading, player } = useRoutePlayer();
  // A character this screen deleted is on its way back already; it must not redirect a second time.
  const [deleting, setDeleting] = useState(false);
  if (role !== 'admin' || (!loading && player === null && !deleting)) {
    return <Navigate to={BACK} replace />;
  }
  return (
    <SubScreen title={t('playerActions.rename')} backTo={BACK} loading={player === null}>
      {player !== null && <RenameForm player={player} />}
      {player !== null && (
        <PlayerDeletion player={player} onDelete={(started) => setDeleting(started)} />
      )}
    </SubScreen>
  );
}

/**
 * Deletes the character for good, with its coin history (spec 9.4), but only once no device holds
 * it; until then it says where to disconnect them. Needs the network.
 */
function PlayerDeletion({
  player,
  onDelete,
}: {
  player: Player;
  /** Told when the delete starts, and again should it fail. */
  onDelete: (started: boolean) => void;
}) {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const goBack = useGoBack(BACK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (player.ownerUids.length > 0) {
    return <p className="px-1 text-sm text-content-muted">{t('deletion.playerHasDevice')}</p>;
  }

  const remove = async (): Promise<void> => {
    if (busy || turnus === null) return;
    setBusy(true);
    setError(null);
    onDelete(true);
    try {
      const result = await deletePlayer(db, turnus.id, player.id);
      if (result.ok) {
        goBack();
        return;
      }
      setError(t('deletion.offline'));
    } catch {
      setError(t('common.somethingWrong'));
    }
    setBusy(false);
    onDelete(false);
  };

  return (
    <DeleteCard
      label={t('deletion.deletePlayer')}
      confirmLabel={t('deletion.confirm')}
      busy={busy}
      error={error}
      onConfirm={() => void remove()}
    >
      <p>{t('deletion.playerText', { name: player.name })}</p>
    </DeleteCard>
  );
}

function RenameForm({ player }: { player: Player }) {
  const { t } = useTranslation();
  const { turnus } = useSession();
  const playersState = usePlayers();
  const goBack = useGoBack(BACK);
  const [name, setName] = useState(player.name);
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === '') {
      setError(t('players.invalidName'));
      return;
    }
    const players = playersState.status === 'ready' ? playersState.data : [];
    if (isNameTaken(trimmed, players, player.id)) {
      setError(t('players.nameTaken'));
      return;
    }
    if (turnus !== null && trimmed !== player.name) {
      void renamePlayer(db, turnus.id, player.id, trimmed);
    }
    goBack();
  };

  return (
    <Card>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <TextInput
          label={t('players.nameLabel')}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
        />
        <FormError message={error} />
        <Button type="submit">{t('playerActions.save')}</Button>
      </form>
    </Card>
  );
}
