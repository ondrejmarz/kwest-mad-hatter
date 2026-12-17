import { type ReactNode } from 'react';

import { cx } from '../lib/cx';

import { Icon, type IconName } from './Icon';

/**
 * One row of a settings-like list (the profile's "Aplikace a skupina" and "Organizátor"): an icon,
 * a label, and on the right either a control (`trailing`) or, for a row that leads somewhere, a
 * chevron. A row with `onClick` is a button; one with only a control is a plain row. Rows go in a
 * card with `divide-y` between them.
 */
export function MenuRow({
  icon,
  label,
  trailing,
  onClick,
  chevron = false,
  danger = false,
  disabled = false,
}: {
  icon: IconName;
  label: string;
  trailing?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const content = (
    <>
      <Icon name={icon} className={cx('h-5 w-5 shrink-0', !danger && 'text-content-muted')} />
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
      {trailing}
      {chevron && <Icon name="chevron" className="h-4 w-4 shrink-0 text-content-muted" />}
    </>
  );
  const className = cx(
    'flex min-h-[48px] w-full items-center gap-3 px-4 text-sm',
    danger ? 'text-danger' : 'text-content',
  );
  if (onClick === undefined) return <div className={className}>{content}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(className, 'disabled:opacity-50')}
    >
      {content}
    </button>
  );
}
