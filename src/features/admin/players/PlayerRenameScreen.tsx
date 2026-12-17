import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { db } from '../../../data/firebase';
import { renamePlayer } from '../../../data/playerAdmin';
import { isNameTaken } from '../../../domain/playerName';
import type { Player } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { SubScreen } from '../../../ui/SubScreen';
import { TextInput } from '../../../ui/TextInput';
import { useGoBack } from '../../../ui/useGoBack';
import { usePlayers, useRoutePlayer, useSession } from '../../session';

const BACK = '/players';

/**
 * "Upravit postavu" (spec 9.4): the character's name, trimmed, never empty and never one another
 * character of the group already has. A plain write, so it works offline and lands once the device
 * is back.
 */
export function PlayerRenameScreen() {
  const { t } = useTranslation();
  const { role } = useSession();
  const { loading, player } = useRoutePlayer();
  if (role !== 'admin' || (!loading && player === null)) return <Navigate to={BACK} replace />;
  return (
    <SubScreen title={t('playerActions.rename')} backTo={BACK} loading={player === null}>
      {player !== null && <RenameForm player={player} />}
    </SubScreen>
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
