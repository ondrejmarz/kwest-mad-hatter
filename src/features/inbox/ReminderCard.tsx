import { Button } from '../../ui/Button';

import type { ReminderItem } from './reminderItems';

/** A reminder in "Čeká na tebe": what waits on the player, why, and the way to see to it. */
export function ReminderCard({ item, onAct }: { item: ReminderItem; onAct: () => void }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-sm text-content">{item.title}</p>
      <p className="mt-1 text-sm text-content-muted">{item.detail}</p>
      <div className="mt-3 flex justify-end">
        <Button variant="secondary" onClick={onAct}>
          {item.action.label}
        </Button>
      </div>
    </div>
  );
}
