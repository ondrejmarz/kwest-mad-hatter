import { type RefObject, useEffect, useRef } from 'react';

import { cx } from '../lib/cx';

/**
 * A soft blur along one edge of a scrolling area, so content leaving the screen dissolves instead
 * of being cut off: at the top once the area is scrolled (so it never sits over a heading), at the
 * bottom while there is more below, over the system bar or the phone's home indicator. The scroll
 * and the content's size are followed outside React (a passive listener and a ResizeObserver
 * flipping one attribute), so scrolling re-renders nothing. Place it in a positioned wrapper next
 * to the scrolling element.
 */
export function ScrollFade({
  scrollRef,
  edge,
}: {
  scrollRef: RefObject<HTMLElement | null>;
  edge: 'top' | 'bottom';
}) {
  const fadeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = scrollRef.current;
    const fade = fadeRef.current;
    if (!scroller || !fade) return undefined;
    const update = (): void => {
      const on =
        edge === 'top'
          ? scroller.scrollTop > 4
          : scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 4;
      fade.dataset.on = on ? 'true' : 'false';
    };
    update();
    scroller.addEventListener('scroll', update, { passive: true });
    // Content that loads or grows changes what is left below without any scrolling.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(scroller);
    if (scroller.firstElementChild) observer?.observe(scroller.firstElementChild);
    return () => {
      scroller.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, [scrollRef, edge]);

  return (
    <div
      ref={fadeRef}
      aria-hidden="true"
      data-on="false"
      className={cx(
        'scroll-fade pointer-events-none absolute inset-x-0 z-10',
        edge === 'top'
          ? 'scroll-fade-top top-0 h-8'
          : 'scroll-fade-bottom bottom-0 h-[calc(env(safe-area-inset-bottom)+2rem)]',
      )}
    />
  );
}
