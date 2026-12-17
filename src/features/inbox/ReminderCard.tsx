import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';

import type { ReminderItem } from './reminderItems';

/**
 * A reminder in "Čeká na tebe": what waits on the player, why, the way to see to it, and a way to
 * say it needn't show any more.
 */
export function ReminderCard({
  item,
  onAct,
  onHide,
}: {
  item: ReminderItem;
  onAct: () => void;
  onHide: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="rounded-card border border-border bg-surface-raised p-4">
      <p className="text-sm font-medium text-content">{item.title}</p>
      <p className="mt-1 text-sm text-content-muted">{item.detail}</p>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="secondary" onClick={onHide}>
          {t('inbox.hide')}
        </Button>
        <Button onClick={onAct}>{item.action.label}</Button>
      </div>
    </div>
  );
}
