import { type ReactNode, useEffect, useRef, useState } from 'react';

import { useTranslation } from '../i18n/LocaleProvider';

import { Button } from './Button';
import { FormError } from './FormError';
import { MenuRow } from './MenuRow';

/**
 * The red delete at the foot of an edit screen, under its card. A tap opens it in place, with what
 * the delete will do and "Zrušit" beside the red confirm, so nothing goes on a single tap and no
 * dialog sits between the screen and back. Opened at the foot of a long form it scrolls itself
 * into view, clear of the tab bar (`scroll-mb-nav`). While the delete works the confirm waits; a
 * failure shows above the buttons.
 */
export function DeleteCard({
  label,
  confirmLabel,
  busy = false,
  error = null,
  onConfirm,
  children,
}: {
  label: string;
  confirmLabel: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const opened = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) opened.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [open]);
  if (!open) {
    return (
      <div className="rounded-card border border-border bg-surface-raised">
        <MenuRow icon="trash" label={label} danger onClick={() => setOpen(true)} />
      </div>
    );
  }
  return (
    <div
      ref={opened}
      className="scroll-mb-nav flex flex-col gap-3 rounded-card border border-danger/40 bg-surface-raised p-4"
    >
      <p className="font-semibold text-danger">{label}</p>
      <div className="flex flex-col gap-2 text-sm text-content">{children}</div>
      <FormError message={error} />
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </Button>
        <Button variant="danger" className="flex-1" disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
