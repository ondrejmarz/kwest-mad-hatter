import { type FormEvent, useState } from 'react';

import type { TaskFields } from '../../../data/catalogAdmin';
import {
  parseLocalized,
  parseLocalizedLines,
  serializeLocalized,
} from '../../../data/importCatalog';
import { deriveReward } from '../../../domain/coins';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Checkbox } from '../../../ui/Checkbox';
import { CoinAmount } from '../../../ui/CoinAmount';
import { FormError } from '../../../ui/FormError';
import { Select } from '../../../ui/Select';
import { TextArea } from '../../../ui/TextArea';
import { TextInput } from '../../../ui/TextInput';

const DIFFICULTIES = [1, 2, 3, 4, 5, 6];

/**
 * The fields of one task (spec 9.4), shared by the organizer's task and the owner's library task
 * (spec 4). Name, description and each category tag are written in one field as `cs|en|de` (like the
 * import), which keeps the form short enough to stay usable on a phone. Coins follow the difficulty
 * formula unless "manual coins" is ticked, which pins an override the TSV importer then leaves alone
 * (spec 5). The caller saves; a failure it reports shows under the fields.
 */
export function TaskForm({
  initial,
  busy = false,
  error = null,
  onSubmit,
}: {
  initial: TaskFields | null;
  busy?: boolean;
  error?: string | null;
  onSubmit: (fields: TaskFields) => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial ? serializeLocalized(initial.name) : '');
  const [description, setDescription] = useState(
    initial ? serializeLocalized(initial.description) : '',
  );
  const [tags, setTags] = useState(() =>
    (initial?.categories ?? []).map(serializeLocalized).join('\n'),
  );
  const [difficulty, setDifficulty] = useState(initial?.difficulty ?? 3);
  const [minPlayers, setMinPlayers] = useState(String(initial?.minPlayers ?? 1));
  const [maxPlayers, setMaxPlayers] = useState(String(initial?.maxPlayers ?? 1));
  const [active, setActive] = useState(initial?.active ?? true);
  const [manual, setManual] = useState(initial?.manualCoins ?? false);
  const [reward, setReward] = useState(String(initial?.coinReward ?? ''));
  const [invalid, setInvalid] = useState<string | null>(null);

  const autoReward = deriveReward(difficulty);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const parsedName = parseLocalized(name);
    if (parsedName.cs.length === 0) {
      setInvalid(t('tasks.invalidName'));
      return;
    }
    const coinReward = manual ? Number(reward) : autoReward;
    if (manual && !Number.isFinite(coinReward)) {
      setInvalid(t('tasks.invalidCoins'));
      return;
    }
    setInvalid(null);
    const min = Math.max(1, Number(minPlayers) || 1);
    const max = Math.max(min, Number(maxPlayers) || min);
    onSubmit({
      name: parsedName,
      description: parseLocalized(description),
      categories: parseLocalizedLines(tags),
      difficulty,
      minPlayers: min,
      maxPlayers: max,
      coinReward,
      manualCoins: manual,
      active,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <TextInput
        label={t('tasks.nameLabel')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="cs|en|de"
        autoFocus
      />
      <TextInput
        label={t('tasks.descriptionLabel')}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="cs|en|de"
      />
      <TextArea
        label={t('tasks.tagsLabel')}
        value={tags}
        onChange={(event) => setTags(event.target.value)}
        placeholder={t('tasks.tagsHint')}
      />
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-content-muted">
          {t('tasks.difficultyLabel')}
        </span>
        <Select
          value={String(difficulty)}
          onChange={(event) => setDifficulty(Number(event.target.value))}
          className="w-full"
        >
          {DIFFICULTIES.map((value) => (
            <option key={value} value={String(value)}>
              {value}
            </option>
          ))}
        </Select>
      </label>
      <div className="flex gap-2">
        <TextInput
          label={t('tasks.minPlayersLabel')}
          value={minPlayers}
          onChange={(event) => setMinPlayers(event.target.value)}
          inputMode="numeric"
        />
        <TextInput
          label={t('tasks.maxPlayersLabel')}
          value={maxPlayers}
          onChange={(event) => setMaxPlayers(event.target.value)}
          inputMode="numeric"
        />
      </div>
      <Checkbox label={t('tasks.activeLabel')} checked={active} onChange={setActive} />
      <Checkbox label={t('tasks.manualCoinsLabel')} checked={manual} onChange={setManual} />
      {manual ? (
        <TextInput
          label={t('tasks.coinRewardLabel')}
          value={reward}
          onChange={(event) => setReward(event.target.value)}
          inputMode="numeric"
        />
      ) : (
        <p className="flex items-center gap-2 text-sm text-content-muted">
          {t('tasks.autoCoins')}
          <CoinAmount amount={autoReward} signed />
        </p>
      )}
      <FormError message={invalid ?? error} />
      <Button type="submit" disabled={busy}>
        {t('tasks.save')}
      </Button>
    </form>
  );
}
