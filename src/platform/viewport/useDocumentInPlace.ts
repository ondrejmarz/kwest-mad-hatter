import { useEffect } from 'react';

/** A field with focus may have the page moved on purpose, to keep it above the keyboard. */
function editing(): boolean {
  const active = document.activeElement;
  return (
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    active instanceof HTMLSelectElement
  );
}

function settle(): void {
  if (editing()) return;
  if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
  for (const element of [document.documentElement, document.body]) {
    if (element.scrollTop !== 0) element.scrollTop = 0;
  }
}

/**
 * Holds the document itself at the top. Only `main` scrolls (`index.css`), yet iOS still shifts the
 * whole page at times, above all once the phone has turned sideways and back: the page then sits
 * higher than the screen, the heading out of reach and the tab bar lifted. After every resize, turn
 * and keyboard closing the page is put back, once right away and once the browser has settled.
 */
export function useDocumentInPlace(): void {
  useEffect(() => {
    let timer = 0;
    const later = (): void => {
      settle();
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 400);
    };
    const events = ['resize', 'orientationchange', 'focusout'] as const;
    for (const event of events) window.addEventListener(event, later);
    return () => {
      window.clearTimeout(timer);
      for (const event of events) window.removeEventListener(event, later);
    };
  }, []);
}
