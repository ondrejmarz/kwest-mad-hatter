import { type ReactNode, useRef } from 'react';

/**
 * A hidden gesture: holding the finger (or the mouse button) on `children` for `ms` calls
 * `onLongPress`; letting go or sliding off sooner does nothing. It wraps headings that open what
 * nobody should find by accident, the organizer unlock and the app owner's page.
 */
export function LongPress({
  onLongPress,
  ms = 3000,
  children,
}: {
  onLongPress: () => void;
  ms?: number;
  children: ReactNode;
}) {
  const timer = useRef<number | null>(null);

  const cancel = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  const start = (): void => {
    cancel();
    timer.current = window.setTimeout(() => {
      timer.current = null;
      onLongPress();
    }, ms);
  };

  return (
    <span
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(event) => event.preventDefault()}
      className="select-none"
    >
      {children}
    </span>
  );
}
