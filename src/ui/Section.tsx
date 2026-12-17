import { type ReactNode } from 'react';

import { cx } from '../lib/cx';

import { SectionLabel } from './SectionLabel';

export interface SectionAction {
  readonly label: string;
  readonly onClick: () => void;
}

/**
 * A titled block of a screen: the heading and its links ("Zobrazit více", "Nová anketa") on one row
 * above whatever the block shows, never inside its card, so every screen reads the same way. The
 * links are plain text (no 44px tap box), so a block doesn't grow when one appears.
 */
export function Section({
  title,
  actions = [],
  children,
  className,
}: {
  title: string;
  actions?: readonly SectionAction[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('flex flex-col gap-2', className)}>
      <div className="flex min-h-5 items-baseline justify-between gap-3">
        <SectionLabel as="h2">{title}</SectionLabel>
        {actions.length > 0 && (
          <div className="flex shrink-0 items-baseline gap-4">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="text-sm font-medium text-accent"
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}
