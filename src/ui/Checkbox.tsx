import { cx } from '../lib/cx';

/**
 * A labelled checkbox used across the admin editors and list filters (spec 9). A `detail` line
 * under the label stays part of it, so a tap anywhere on either line toggles the box.
 */
export function Checkbox({
  label,
  detail,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={cx(
        'flex gap-2 text-sm text-content',
        detail === undefined ? 'items-center' : 'items-start',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        // Level with the label's first line when a detail line runs under it.
        className={cx('h-4 w-4 shrink-0', detail !== undefined && 'mt-0.5')}
      />
      {detail === undefined ? (
        label
      ) : (
        <span className="min-w-0">
          <span className="block">{label}</span>
          <span className="block text-xs text-content-muted">{detail}</span>
        </span>
      )}
    </label>
  );
}
