import { type FormEvent, useState } from 'react';

import {
  DEFAULT_GROUP_SETTINGS,
  MAX_GROUP_NAME_LENGTH,
  MAX_SLUG_LENGTH,
  slugify,
  validateGroupDraft,
} from '../../../domain/group';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';
import { TextInput } from '../../../ui/TextInput';
import { TermsField } from '../../admin/settings/TermsField';
import { groupErrorKey } from '../groupErrorKey';

import type { WizardState } from './wizardState';

/**
 * "Základ" (spec 2, 4): the name, the slug (made from the name until edited by hand) and the group
 * code (suggested, may be overwritten). A taken slug is caught here against the groups listed; the
 * write checks again.
 */
export function BasicsStep({
  state,
  takenSlugs,
  onChange,
  onNext,
}: {
  state: WizardState;
  takenSlugs: readonly string[];
  onChange: (patch: Partial<WizardState>) => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);

  const next = (event: FormEvent): void => {
    event.preventDefault();
    const checked = validateGroupDraft(
      {
        name: state.name,
        slug: state.slug,
        playerCode: state.code,
        settings: DEFAULT_GROUP_SETTINGS,
      },
      takenSlugs,
    );
    if (!checked.ok) {
      const { key, params } = groupErrorKey(checked.error);
      setError(t(key, params));
      return;
    }
    setError(null);
    onChange({
      name: checked.value.name,
      slug: checked.value.slug,
      code: checked.value.playerCode,
    });
    onNext();
  };

  return (
    <Card>
      <form onSubmit={next} className="flex flex-col gap-3">
        <TextInput
          label={t('owner.nameLabel')}
          value={state.name}
          onChange={(event) =>
            onChange({
              name: event.target.value,
              ...(state.slugEdited ? {} : { slug: slugify(event.target.value) }),
            })
          }
          maxLength={MAX_GROUP_NAME_LENGTH}
          autoFocus
        />
        <div>
          <TextInput
            label={t('owner.slugLabel')}
            value={state.slug}
            onChange={(event) =>
              onChange({ slug: event.target.value.toLowerCase(), slugEdited: true })
            }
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
            value={state.code}
            onChange={(event) => onChange({ code: event.target.value.toUpperCase() })}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
          />
          <p className="mt-1 text-xs text-content-muted">{t('owner.codeHint')}</p>
        </div>
        <TermsField value={state.terms} onChange={(terms) => onChange({ terms })} />
        <FormError message={error} />
        <Button type="submit">{t('founding.next')}</Button>
      </form>
    </Card>
  );
}
