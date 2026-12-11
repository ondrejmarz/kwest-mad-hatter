import { type FormEvent, useState } from 'react';

import type { RewardFields } from '../../../data/catalogAdmin';
import {
  parseLocalized,
  parseLocalizedLines,
  serializeLocalized,
} from '../../../data/importCatalog';
import type { RewardForm as RewardFormKind } from '../../../domain/types';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Checkbox } from '../../../ui/Checkbox';
import { FormError } from '../../../ui/FormError';
import { Select } from '../../../ui/Select';
import { TextArea } from '../../../ui/TextArea';
import { TextInput } from '../../../ui/TextInput';

const FORMS: readonly RewardFormKind[] = ['reward', 'punish_someone', 'punish_all'];

/**
 * The fields of one reward (spec 9.4), shared by the organizer's reward and the owner's library
 * reward (spec 4). Name, description and each tag are one `cs|en|de` field (like the import),
 * keeping the form short on mobile. `punish_someone` also picks how many players it targets (a
 * min–max range, like a group task); other forms carry no targets. The caller saves.
 */
export function RewardForm({
  initial,
  busy = false,
  error = null,
  onSubmit,
}: {
  initial: RewardFields | null;
  busy?: boolean;
  error?: string | null;
  onSubmit: (fields: RewardFields) => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial ? serializeLocalized(initial.name) : '');
  const [description, setDescription] = useState(
    initial ? serializeLocalized(initial.description) : '',
  );
  const [tags, setTags] = useState(() =>
    (initial?.categories ?? []).map(serializeLocalized).join('\n'),
  );
  const [price, setPrice] = useState(String(initial?.price ?? ''));
  const [form, setForm] = useState<RewardFormKind>(initial?.form ?? 'reward');
  const [minTargets, setMinTargets] = useState(String(initial?.minTargets || 1));
  const [maxTargets, setMaxTargets] = useState(String(initial?.maxTargets || 1));
  const [active, setActive] = useState(initial?.active ?? true);
  const [invalid, setInvalid] = useState<string | null>(null);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const parsedName = parseLocalized(name);
    if (parsedName.cs.length === 0) {
      setInvalid(t('rewards.invalidName'));
      return;
    }
    const priceValue = Number(price);
    if (!Number.isFinite(priceValue) || priceValue < 0) {
      setInvalid(t('rewards.invalidPrice'));
      return;
    }
    setInvalid(null);
    const min = form === 'punish_someone' ? Math.max(1, Number(minTargets) || 1) : 0;
    const max = form === 'punish_someone' ? Math.max(min, Number(maxTargets) || min) : 0;
    onSubmit({
      name: parsedName,
      description: parseLocalized(description),
      categories: parseLocalizedLines(tags),
      price: priceValue,
      form,
      minTargets: min,
      maxTargets: max,
      // Every reward is a sealed-bid auction won by one player per day, so exclusivity is inherent —
      // not an admin option (otherwise a bid would win nothing definite). Always on.
      exclusivePerDay: true,
      active,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <TextInput
        label={t('rewards.nameLabel')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="cs|en|de"
        autoFocus
      />
      <TextInput
        label={t('rewards.descriptionLabel')}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="cs|en|de"
      />
      <TextArea
        label={t('rewards.tagsLabel')}
        value={tags}
        onChange={(event) => setTags(event.target.value)}
        placeholder={t('rewards.tagsHint')}
      />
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
          onChange={(event) => setForm(event.target.value as RewardFormKind)}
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
      <Checkbox label={t('rewards.activeLabel')} checked={active} onChange={setActive} />
      <FormError message={invalid ?? error} />
      <Button type="submit" disabled={busy}>
        {t('rewards.save')}
      </Button>
    </form>
  );
}
