import { type ReactNode } from 'react';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { formatItems } from '../../../i18n/plurals';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { FormError } from '../../../ui/FormError';

import type { WizardState } from './wizardState';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-content-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right text-content">{children}</dd>
    </div>
  );
}

/**
 * "Shrnutí" (spec 4): what the group will be, then founding it. A copy names its source; a group
 * from the library says how many tasks and rewards it takes. A write refused before anything is in
 * (offline, a slug taken meanwhile) shows here.
 */
export function SummaryStep({
  state,
  copyName,
  error,
  onFound,
}: {
  state: WizardState;
  /** The group being copied, or `null` when the items come from the library. */
  copyName: string | null;
  /** Why the group could not be written, before anything was. */
  error: string | null;
  onFound: () => void;
}) {
  const { t, locale } = useTranslation();
  return (
    <Card>
      <div className="flex flex-col gap-4">
        <dl className="flex flex-col gap-2 text-sm">
          <Row label={t('owner.nameLabel')}>{state.name}</Row>
          <Row label={t('owner.slugLabel')}>
            <span className="font-mono">{state.slug}</span>
          </Row>
          <Row label={t('owner.codeLabel')}>
            <span className="font-mono">{state.code}</span>
          </Row>
          {copyName !== null ? (
            <Row label={t('founding.copyOf')}>{copyName}</Row>
          ) : (
            <>
              <Row label={t('founding.steps.tasks')}>
                {formatItems(locale, state.taskIds.length, 'tasks')}
              </Row>
              <Row label={t('founding.steps.rewards')}>
                {formatItems(locale, state.rewardIds.length, 'rewards')}
              </Row>
            </>
          )}
        </dl>
        <p className="text-sm text-content-muted">
          {t(copyName !== null ? 'founding.copyNote' : 'founding.hiddenNote')}
        </p>
        <FormError message={error} />
        <Button onClick={onFound}>{t('owner.create')}</Button>
      </div>
    </Card>
  );
}
