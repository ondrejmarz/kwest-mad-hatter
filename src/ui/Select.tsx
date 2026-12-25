import { type SelectHTMLAttributes } from 'react';

import { cx } from '../lib/cx';

/**
 * The shared styled `<select>` used by the list sort and filter controls and the dialog pickers
 * (spec 9). A select is as wide as its longest option, so it is capped to its container.
 */
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        'select-caret h-9 max-w-full rounded-inner border border-border bg-surface px-3.5 text-sm text-content',
        className,
      )}
      {...props}
    />
  );
}
