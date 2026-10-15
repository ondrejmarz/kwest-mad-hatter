import { useTranslation } from '../../i18n/LocaleProvider';
import { cx } from '../../lib/cx';
import { Badge } from '../../ui/Badge';

import { useInbox } from './InboxProvider';

/**
 * The bell in the header that opens the inbox (spec 7). Its number counts what waits on the player
 * and what is new to this device; with nothing there the bell stays quiet.
 */
export function InboxButton() {
  const { t } = useTranslation();
  const { count, openInbox } = useInbox();
  return (
    <button
      type="button"
      onClick={openInbox}
      aria-label={count > 0 ? t('inbox.openCount', { count }) : t('inbox.title')}
      // Pulled in towards the Exit button beside it, so the two icons read as one group.
      className={cx(
        'tap-target relative -ml-1 flex items-center justify-center',
        count > 0 ? 'text-accent' : 'text-content-muted',
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {count > 0 && <Badge className="absolute right-0.5 top-1">{count > 9 ? '9+' : count}</Badge>}
    </button>
  );
}
