import { type ReactNode, useEffect, useRef } from 'react';

import { cx } from '../../lib/cx';

/**
 * One tickable row of the library picker: a category with its count, or an item with what it pays.
 * A category that is only partly picked shows the box half filled.
 */
export function LibraryCheckRow({
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
  label,
  detail,
  trailing,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  detail?: string;
  trailing?: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // "Some of it" has no attribute, only this property.
  useEffect(() => {
    if (ref.current !== null) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label
      className={cx(
        'flex min-h-[48px] cursor-pointer items-center gap-3 px-4 py-2 text-sm text-content',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 shrink-0"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {detail !== undefined && detail !== '' && (
          <span className="block truncate text-xs text-content-muted">{detail}</span>
        )}
      </span>
      {trailing}
    </label>
  );
}
