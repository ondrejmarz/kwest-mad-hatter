import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useTranslation } from '../i18n/LocaleProvider';

import { useBackLayer } from './backLayers';
import { Icon } from './Icon';
import { isTopDialog, trackOpenDialog } from './openDialogs';

/**
 * Centered modal dialog — the shared surface for every dialog in the app (a code prompt, a player
 * detail, a task/reward action). It closes on Escape, on a click anywhere in the dim outside the
 * panel, and on the round ✕ button that sits just below the panel — one dismiss control for the whole
 * app (no per-panel corner ✕). The panel is top-anchored so a tall dialog rides up over the app-name
 * header (never the whole header) instead of overflowing, and scrolls inside itself; the ✕ stays put
 * right beneath it. The page behind is locked so only the dialog scrolls (spec 15.8). An `action`
 * sits top right, level with the title, like a profile card's header. A dialog holding work that a
 * stray tap must not throw away turns off `closeOnBackdrop`, leaving the ✕ and Escape. The system
 * back (Android's back button) closes it too, the top one first, without leaving the screen below;
 * so does Escape, which only the top one hears.
 */
export function Dialog({
  open,
  onClose,
  title,
  action,
  ariaLabel,
  closeOnBackdrop = true,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** A control on the title row, such as a picker for what the dialog shows. */
  action?: ReactNode;
  /** Accessible name when no visible `title` is rendered (the panel draws its own header). */
  ariaLabel?: string;
  /** Whether a tap on the dim around the panel closes it. */
  closeOnBackdrop?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  // This dialog's identity among the open ones, so one opened over it takes the Escape key.
  const [self] = useState(() => ({}));
  // Counted apart from the key handler below, which re-binds whenever a caller passes a new onClose.
  useEffect(() => (open ? trackOpenDialog(self) : undefined), [open, self]);
  useBackLayer(open, onClose);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      // One press closes one dialog: the top one marks the key as handled, so the dialog below,
      // which becomes the top one as soon as it closes, lets the same press go.
      if (event.key !== 'Escape' || event.defaultPrevented || !isTopDialog(self)) return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKey);
    // Lock the page behind the modal so only the dialog scrolls (spec 15.8).
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose, self]);

  if (!open) return null;

  return createPortal(
    <div
      // A strong dim plus a light blur pushes the app behind well back, so the dialog reads as the
      // only thing on screen.
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-black/60 px-2 backdrop-blur-sm"
      // Centered when it fits; a full-height dialog fills the space (capped by the panel's max-height)
      // and so rides up to just below the safe area, covering the app name but not the header's top
      // edge. The bottom inset keeps the ✕ off the home indicator.
      style={{
        paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)',
      }}
      onClick={closeOnBackdrop ? onClose : undefined}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title ?? ariaLabel}
        className="w-full max-w-lg overflow-y-auto rounded-card border border-border bg-surface-raised p-5 shadow-lg"
        // Cap the panel so the ✕ below it always stays on screen; the panel itself scrolls.
        style={{
          maxHeight: 'calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 6rem)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        {(title !== undefined || action !== undefined) && (
          // When the title and the action don't fit on one line, the action wraps below it, still
          // on the right, rather than squeezing the title.
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {title !== undefined && <h2 className="text-lg font-semibold text-content">{title}</h2>}
            {action !== undefined && <div className="ml-auto max-w-full">{action}</div>}
          </div>
        )}
        {children}
      </div>
      {/* The one dismiss control: a round ✕ hugging the bottom of the panel, so people learn to
          reach for it. The dim around it usually closes too (the presentation div above). */}
      <button
        type="button"
        aria-label={t('common.close')}
        onClick={onClose}
        className="mt-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-content-muted shadow-lg"
      >
        <Icon name="close" className="h-5 w-5" />
      </button>
    </div>,
    document.body,
  );
}
