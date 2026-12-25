import { type ReactNode } from 'react';

import { Dialog } from './Dialog';
import type { IconName } from './Icon';
import { MenuRow } from './MenuRow';

export interface SheetAction {
  readonly id: string;
  readonly icon: IconName;
  readonly label: string;
  readonly onSelect: () => void;
  readonly danger?: boolean;
}

/**
 * What a tap on a card offers: the card's head (`header`), a line on why something can't be done
 * (`note`), and the actions the viewer may take, each a row that leads to a screen of its own. The
 * caller lists only what the viewer's role and the game allow, so a new action is one more entry.
 */
export function ActionSheet({
  ariaLabel,
  header,
  note,
  actions,
  onClose,
}: {
  ariaLabel: string;
  header: ReactNode;
  note?: ReactNode;
  actions: readonly SheetAction[];
  onClose: () => void;
}) {
  return (
    <Dialog open onClose={onClose} ariaLabel={ariaLabel}>
      {header}
      {note !== undefined && note !== null && note !== false && (
        <div className="mt-3 flex flex-col gap-1 text-sm text-content-muted">{note}</div>
      )}
      {actions.length > 0 && (
        <div className="mt-4 divide-y divide-border rounded-inner border border-border bg-surface">
          {actions.map((action) => (
            <MenuRow
              key={action.id}
              icon={action.icon}
              label={action.label}
              chevron
              danger={action.danger === true}
              onClick={action.onSelect}
            />
          ))}
        </div>
      )}
    </Dialog>
  );
}
