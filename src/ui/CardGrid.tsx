import { type ReactNode } from 'react';

import { cx } from '../lib/cx';

/**
 * The cards of a list (spec 9): one column on a phone, two side by side from a tablet up and three
 * on a wide desktop, each card in a row as tall as the tallest one beside it.
 */
export function CardGrid({
  as: Tag = 'div',
  children,
  className,
}: {
  as?: 'div' | 'ul';
  children: ReactNode;
  className?: string;
}) {
  return (
    <Tag className={cx('grid gap-2 md:grid-cols-2 xl:grid-cols-3', className)}>{children}</Tag>
  );
}
