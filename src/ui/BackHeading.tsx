import { useNavigate } from 'react-router-dom';

import { useTranslation } from '../i18n/LocaleProvider';

import { Icon } from './Icon';

/**
 * The heading of a page opened from a menu rather than a tab (the rules, "O aplikaci"): the page's
 * title after an arrow back to where it was opened from.
 */
export function BackHeading({ title, backTo }: { title: string; backTo: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={t('common.back')}
        title={t('common.back')}
        onClick={() => void navigate(backTo)}
        className="tap-target -ml-3 flex items-center justify-center rounded-full text-content"
      >
        <Icon name="back" />
      </button>
      <h1 className="text-2xl font-bold text-content">{title}</h1>
    </div>
  );
}
