import { useLocation, useNavigate } from 'react-router-dom';

import { useTranslation } from '../i18n/LocaleProvider';

import { Icon } from './Icon';

/**
 * The heading of a page opened from a menu rather than a tab (the rules, "O aplikaci"): the page's
 * title after an arrow back to where it was opened from. Opened from there (its opener passes
 * `state.from`), the arrow steps back like the system back does; reached any other way, it replaces
 * the page, so neither leaves a loop in the history.
 */
export function BackHeading({ title, backTo }: { title: string; backTo: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const cameFrom = (location.state as { from?: unknown } | null)?.from === backTo;
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={t('common.back')}
        title={t('common.back')}
        onClick={() => void (cameFrom ? navigate(-1) : navigate(backTo, { replace: true }))}
        className="tap-target -ml-3 flex items-center justify-center rounded-full text-content"
      >
        <Icon name="back" />
      </button>
      <h1 className="text-2xl font-bold text-content">{title}</h1>
    </div>
  );
}
