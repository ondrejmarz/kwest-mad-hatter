import type { ReactNode } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';

/**
 * One notice in the inbox: what happened and a line about it, an optional amount on the right, and a
 * dot while it is new to this device. Tapping it opens the whole thing.
 */
export function NoticeRow({
  title,
  detail,
  trailing,
  unread,
  onOpen,
}: {
  title: string;
  detail: string;
  trailing?: ReactNode;
  unread: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 border-t border-border py-2 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-content">{title}</span>
        <span className="block text-xs text-content-muted">{detail}</span>
      </span>
      {trailing}
      {unread && (
        <span className="h-2 w-2 shrink-0 rounded-full bg-accent">
          <span className="sr-only">{t('inbox.fresh')}</span>
        </span>
      )}
    </button>
  );
}
