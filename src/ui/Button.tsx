import { type ButtonHTMLAttributes } from 'react';

import { cx } from '../lib/cx';

type Variant = 'primary' | 'secondary' | 'warning' | 'danger' | 'ghost';
type Size = 'default' | 'icon';

/** `warning` is an action with a cost for someone else, in the colour of the note that says so. */
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-white',
  secondary: 'border border-border bg-surface-raised text-content',
  warning: 'bg-warning text-white',
  danger: 'bg-danger text-white',
  ghost: 'text-content',
};

/**
 * `default` keeps the 44px comfortable tap target, with the inner radius every control inside a
 * card shares; `icon` is a compact 36px circle for one `Icon` (an SVG, never a text glyph such as
 * "+", which iOS fonts set below the centre), matching the height of a list-toolbar `Select`.
 */
const SIZES: Record<Size, string> = {
  default: 'tap-target rounded-inner px-4 py-2 text-sm',
  icon: 'h-9 w-9 shrink-0 rounded-full',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** A button's look, for a link that has to look like one (an anchor can't be a `Button`). */
export function buttonClassName(variant: Variant = 'primary', size: Size = 'default'): string {
  return cx(
    'inline-flex items-center justify-center gap-2 font-medium',
    'transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    SIZES[size],
    VARIANTS[variant],
  );
}

export function Button({
  variant = 'primary',
  size = 'default',
  className,
  type,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      className={cx(buttonClassName(variant, size), className)}
      {...props}
    />
  );
}
