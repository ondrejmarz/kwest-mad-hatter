import { type FormEvent, useState } from 'react';

import { db } from '../../data/firebase';
import { type CreatedGroup, createGroup } from '../../data/transactions/createGroup';
import {
  DEFAULT_GROUP_SETTINGS,
  MAX_GROUP_NAME_LENGTH,
  MAX_SLUG_LENGTH,
  slugify,
  validateGroupDraft,
} from '../../domain/group';
import { useTranslation } from '../../i18n/LocaleProvider';
import { randomCode } from '../../platform/random/randomCode';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { FormError } from '../../ui/FormError';
import { SectionLabel } from '../../ui/SectionLabel';
import { TextInput } from '../../ui/TextInput';
import { SettingsFields } from '../admin/settings/SettingsFields';
import {
  fromSettingsForm,
  type SettingsForm,
  toSettingsForm,
} from '../admin/settings/settingsForm';
import { InviteCodeCard } from '../organizers';
import { useSession } from '../session';

import { groupErrorKey } from './groupErrorKey';

/**
 * "Nová skupina" (spec 2): the name, the slug (made from the name until edited by hand), the group
 * code (suggested, may be overwritten) and the settings, preset to the defaults. The group is
 * founded hidden, with a first organizer invite this dialog then shows; the owner opens it to
 * players in its detail once it is ready.
 */
export function NewGroupDialog({
  takenSlugs,
  onClose,
}: {
  takenSlugs: readonly string[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { uid } = useSession();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [code, setCode] = useState(() => randomCode(6));
  const [settings, setSettings] = useState<SettingsForm>(() =>
    toSettingsForm(DEFAULT_GROUP_SETTINGS),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ group: CreatedGroup; name: string } | null>(null);

  const changeName = (next: string): void => {
    setName(next);
    if (!slugEdited) setSlug(slugify(next));
  };

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (uid === null || busy) return;
    const draft = { name, slug, playerCode: code, settings: fromSettingsForm(settings) };
    // The groups already listed answer a taken slug at once; the write checks again.
    const checked = validateGroupDraft(draft, takenSlugs);
    if (!checked.ok) {
      const { key, params } = groupErrorKey(checked.error);
      setError(t(key, params));
      return;
    }
    setBusy(true);
    setError(null);
    const result = await createGroup(db, uid, draft);
    setBusy(false);
    if (result.ok) {
      setCreated({ group: result.value, name: checked.value.name });
    } else {
      const { key, params } = groupErrorKey(result.error);
      setError(t(key, params));
    }
  };

  return (
    <Dialog open onClose={onClose} title={t('owner.newGroup')} closeOnBackdrop={false}>
      {created !== null ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-content-muted">{t('owner.created', { name: created.name })}</p>
          <InviteCodeCard
            invite={created.group.invite}
            slug={created.group.slug}
            groupName={created.name}
          />
          <Button onClick={onClose}>{t('common.done')}</Button>
        </div>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
          <TextInput
            label={t('owner.nameLabel')}
            value={name}
            onChange={(event) => changeName(event.target.value)}
            maxLength={MAX_GROUP_NAME_LENGTH}
            autoFocus
          />
          <div>
            <TextInput
              label={t('owner.slugLabel')}
              value={slug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value.toLowerCase());
              }}
              maxLength={MAX_SLUG_LENGTH}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
            />
            <p className="mt-1 text-xs text-content-muted">{t('owner.slugHint')}</p>
          </div>
          <div>
            <TextInput
              label={t('owner.codeLabel')}
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
            <p className="mt-1 text-xs text-content-muted">{t('owner.codeHint')}</p>
          </div>
          <SectionLabel as="h3" className="mt-2">
            {t('owner.settingsTitle')}
          </SectionLabel>
          <SettingsFields form={settings} onChange={setSettings} />
          <FormError message={error} />
          <Button type="submit" disabled={busy}>
            {t('owner.create')}
          </Button>
        </form>
      )}
    </Dialog>
  );
}
