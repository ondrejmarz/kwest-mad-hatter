import { type ReactNode } from 'react';

import { cx } from '../lib/cx';

/**
 * A card inside a card (a player's task, a stat, a round's categories): the inner radius, one shade
 * below the card it sits in, and an optional title in the one label style every inner card shares.
 */
export function InnerCard({
  title,
  className,
  children,
}: {
  title?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cx('rounded-inner border border-border bg-surface p-3', className)}>
      {title !== undefined && <InnerCardTitle>{title}</InnerCardTitle>}
      {children}
    </div>
  );
}

/** An inner card's title, for an inner card built by hand (a button, say). */
export function InnerCardTitle({
  as: Tag = 'p',
  children,
}: {
  as?: 'p' | 'span' | 'h3';
  children: ReactNode;
}) {
  return <Tag className="text-xs font-medium text-content-muted">{children}</Tag>;
}
