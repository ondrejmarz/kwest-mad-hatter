import { type ReactNode } from 'react';

import { useTranslation } from '../i18n/LocaleProvider';

import { Icon } from './Icon';
import { useGoBack } from './useGoBack';

/**
 * The heading of a page opened from a menu or a card rather than a tab (the rules, "O aplikaci", a
 * player's coins): the page's title after an arrow back to where it was opened from (`useGoBack`).
 * An `action` sits at the end of the row, such as a picker for what the page shows.
 */
export function BackHeading({
  title,
  backTo,
  action,
}: {
  title: string;
  backTo: string;
  action?: ReactNode;
}) {
  const { t } = useTranslation();
  const goBack = useGoBack(backTo);
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={t('common.back')}
        title={t('common.back')}
        onClick={goBack}
        className="tap-target -ml-3 flex shrink-0 items-center justify-center rounded-full text-content"
      >
        <Icon name="back" />
      </button>
      <h1 className="min-w-0 flex-1 text-2xl font-bold text-content">{title}</h1>
      {action !== undefined && <div className="shrink-0">{action}</div>}
    </div>
  );
}
