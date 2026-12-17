import { type TextareaHTMLAttributes } from 'react';

import { cx } from '../lib/cx';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  /** Pasted data such as a table: small monospaced text in a taller box. */
  code?: boolean;
}

/** A multi-line field, the look of `TextInput` with the same inner radius (the editors, the import). */
export function TextArea({ label, code = false, className, ...props }: TextAreaProps) {
  return (
    <label className="block">
      {label !== undefined && (
        <span className="mb-1 block text-sm font-medium text-content-muted">{label}</span>
      )}
      <textarea
        className={cx(
          'w-full rounded-inner border border-border bg-surface px-4 py-3 text-content',
          'outline-none placeholder:text-content-muted focus:border-accent',
          code ? 'min-h-32 font-mono text-xs' : 'min-h-20 text-sm',
          className,
        )}
        {...props}
      />
    </label>
  );
}
