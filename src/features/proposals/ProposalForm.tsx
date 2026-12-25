import { type FormEvent, useState } from 'react';

import { deriveReward } from '../../domain/coins';
import {
  MAX_PROPOSAL_DIFFICULTY,
  type ProposalDraft,
  type ProposalKind,
  validateProposalDraft,
} from '../../domain/proposal';
import type { LocalizedText, RewardForm } from '../../domain/types';
import { useTranslation } from '../../i18n/LocaleProvider';
import { localize } from '../../i18n/localize';
import { categoryLabel } from '../../lib/category';
import { Button } from '../../ui/Button';
import { ChoicePills } from '../../ui/ChoicePills';
import { CoinAmount } from '../../ui/CoinAmount';
import { FormError } from '../../ui/FormError';
import { Select } from '../../ui/Select';
import { TextArea } from '../../ui/TextArea';
import { TextInput } from '../../ui/TextInput';

import { proposalErrorKey } from './proposalErrorKey';

const DIFFICULTIES = Array.from({ length: MAX_PROPOSAL_DIFFICULTY }, (_, index) => index + 1);
const FORMS: readonly RewardForm[] = ['reward', 'punish_someone', 'punish_all'];

// An empty field is no number (`Number('')` would read it as 0).
const toNumber = (typed: string): number => (typed.trim() === '' ? Number.NaN : Number(typed));

/**
 * A player's proposal (spec 5): the organizer's task or reward form, less what is the organizer's to
 * set. A task's coins follow its difficulty, and it is active once approved. The player writes in
 * their own language, the categories they pick from the ones the group already uses. The caller
 * sends it; a failure it reports shows under the fields.
 */
export function ProposalForm({
  kind,
  categories,
  busy,
  error,
  onSubmit,
}: {
  kind: ProposalKind;
  categories: readonly LocalizedText[];
  busy: boolean;
  error: string | null;
  onSubmit: (draft: ProposalDraft) => void;
}) {
  const { t, locale } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [difficulty, setDifficulty] = useState(3);
  const [minPlayers, setMinPlayers] = useState('1');
  const [maxPlayers, setMaxPlayers] = useState('1');
  const [price, setPrice] = useState('');
  const [form, setForm] = useState<RewardForm>('reward');
  const [minTargets, setMinTargets] = useState('1');
  const [maxTargets, setMaxTargets] = useState('1');
  const [invalid, setInvalid] = useState<string | null>(null);

  // What the player writes goes in their own language; the organizer adds the others.
  const written = (text: string): LocalizedText => ({ cs: '', en: '', de: '', [locale]: text });

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const shared = {
      name: written(name),
      description: written(description),
      categories: categories.filter((category) => picked.includes(category.cs)),
    };
    const targeted = form === 'punish_someone';
    const draft: ProposalDraft =
      kind === 'task'
        ? {
            kind,
            ...shared,
            difficulty,
            minPlayers: toNumber(minPlayers),
            maxPlayers: toNumber(maxPlayers),
          }
        : {
            kind,
            ...shared,
            price: toNumber(price),
            form,
            minTargets: targeted ? toNumber(minTargets) : 0,
            maxTargets: targeted ? toNumber(maxTargets) : 0,
          };
    const checked = validateProposalDraft(draft);
    if (!checked.ok) {
      setInvalid(t(...proposalErrorKey(checked.error)));
      return;
    }
    setInvalid(null);
    onSubmit(checked.value);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <TextInput
        label={t('proposals.nameLabel')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        autoFocus
      />
      <TextArea
        label={t('proposals.descriptionLabel')}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      {categories.length > 0 && (
        <ChoicePills
          label={t('proposals.categoriesLabel')}
          options={categories.map((category) => ({
            id: category.cs,
            label: categoryLabel(localize(category, locale)),
          }))}
          selected={picked}
          max={categories.length}
          onChange={setPicked}
        />
      )}
      {kind === 'task' ? (
        <>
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
          <p className="flex items-center gap-2 text-sm text-content-muted">
            {t('tasks.autoCoins')}
            <CoinAmount amount={deriveReward(difficulty)} signed />
          </p>
        </>
      ) : (
        <>
          <TextInput
            label={t('rewards.priceLabel')}
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            inputMode="numeric"
          />
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-content-muted">
              {t('rewards.formLabel')}
            </span>
            <Select
              value={form}
              onChange={(event) => setForm(event.target.value as RewardForm)}
              className="w-full"
            >
              {FORMS.map((value) => (
                <option key={value} value={value}>
                  {t(`rewards.forms.${value}`)}
                </option>
              ))}
            </Select>
          </label>
          {form === 'punish_someone' && (
            <div className="flex gap-2">
              <TextInput
                label={t('rewards.minTargetsLabel')}
                value={minTargets}
                onChange={(event) => setMinTargets(event.target.value)}
                inputMode="numeric"
              />
              <TextInput
                label={t('rewards.maxTargetsLabel')}
                value={maxTargets}
                onChange={(event) => setMaxTargets(event.target.value)}
                inputMode="numeric"
              />
            </div>
          )}
        </>
      )}
      <FormError message={invalid ?? error} />
      <Button type="submit" disabled={busy}>
        {t('proposals.send')}
      </Button>
    </form>
  );
}
