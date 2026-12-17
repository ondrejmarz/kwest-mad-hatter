import { useEffect, useRef, type RefObject } from 'react';

/**
 * Horizontal swipe between the tabs. Touch only: desktop users click the tab bar.
 *
 * The screen follows the finger and fades a little as it goes. Let go past a good part of the
 * screen, or with a quick flick, and it keeps moving in the same direction at the speed it was
 * thrown, fading out; only then does `onCommit` switch the tab, and the next screen glides in from
 * the other side (`swipe-in-*` in index.css). Let go short of that and it eases back. At the first
 * or last tab the pull meets a soft resistance and eases back too.
 *
 * The gesture yields to anything that scrolls sideways (an `overflow-x` row, or `[data-no-swipe]`),
 * to a mostly vertical drag, and to the strips along the screen edges where the system's own back
 * gesture lives. The screen is left where the throw ended (faded out) so nothing flashes before the
 * next screen mounts: whoever navigates calls `settleSwipe` once it has.
 */
export type SwipeDirection = 'next' | 'prev';

interface SwipeOptions {
  /** Is there a tab to move to in this direction? Decides between following and resisting. */
  readonly hasNeighbor: (dir: SwipeDirection) => boolean;
  /** Fired once the screen has left: switch to the adjacent tab here. */
  readonly onCommit: (dir: SwipeDirection) => void;
  /** Turn the whole gesture off (e.g. on a route that is not a tab). */
  readonly enabled?: boolean;
}

const EDGE_GUARD = 24; // px along each screen edge left to the system's back gesture
const ACTIVATE = 10; // px of travel before a drag is claimed as horizontal
const RUBBER_LIMIT = 80; // px the pull past the first/last tab eases toward
const FADE = 0.4; // how much of the opacity a full-width drag takes away
const FLICK_SPEED = 0.45; // px/ms: a throw at least this fast commits early…
const FLICK_MIN = 48; // …but only after this much travel
const VELOCITY_WINDOW = 80; // ms of recent movement the release speed is measured over

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** How far the screen must travel to commit without a flick: a good part of it, never a nudge. */
function commitDistance(width: number): number {
  return Math.max(96, width * 0.35);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Walk up from the touch target: bail if the gesture began inside something that scrolls sideways. */
function startedInHorizontalScroller(target: EventTarget | null, root: HTMLElement): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== root) {
    if (node.dataset.noSwipe !== undefined) return true;
    const style = getComputedStyle(node);
    if (
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      node.scrollWidth > node.clientWidth
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function place(el: HTMLElement, x: number, opacity: number, transition: string): void {
  el.style.transition = transition;
  el.style.transform = x === 0 ? '' : `translateX(${x}px)`;
  el.style.opacity = opacity === 1 ? '' : String(opacity);
}

/** Puts a thrown screen back in place, without animating: call it once the next screen is mounted. */
export function settleSwipe(el: HTMLElement | null): void {
  if (el) place(el, 0, 1, 'none');
}

export function useHorizontalSwipe<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: SwipeOptions,
): void {
  // Keep the latest callbacks without re-attaching listeners every render.
  const optsRef = useRef(options);
  optsRef.current = options;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let startX = 0;
    let startY = 0;
    let tracking = false; // a touch is down in a swipeable spot
    let active = false; // committed to a horizontal drag
    let leaving = false; // the screen is on its way out: ignore touches until the switch
    let samples: { x: number; t: number }[] = [];

    const width = () => el.clientWidth || window.innerWidth;
    const opacityAt = (x: number) => 1 - FADE * Math.min(Math.abs(x) / width(), 1);

    const reset = () => {
      tracking = false;
      active = false;
      samples = [];
    };

    /** Release speed in px/ms (signed), from the last few moves rather than the whole drag. */
    const releaseVelocity = (): number => {
      const last = samples[samples.length - 1];
      if (!last) return 0;
      const first = samples.find((s) => last.t - s.t <= VELOCITY_WINDOW) ?? last;
      const dt = last.t - first.t;
      return dt > 0 ? (last.x - first.x) / dt : 0;
    };

    const springBack = () => {
      place(el, 0, 1, `transform 320ms ${EASE_OUT}, opacity 320ms ${EASE_OUT}`);
    };

    const throwOut = (dir: SwipeDirection, from: number, velocity: number) => {
      if (prefersReducedMotion()) {
        optsRef.current.onCommit(dir);
        return;
      }
      leaving = true;
      const sign = dir === 'next' ? -1 : 1;
      const target = sign * width() * 0.6;
      const remaining = Math.abs(target - from);
      // Keep the speed it was thrown at, within reason, so the motion carries on instead of jumping.
      const speed = Math.max(Math.abs(velocity), 0.9);
      const duration = Math.round(Math.min(Math.max(remaining / speed, 140), 240));
      const curve = 'cubic-bezier(0.25, 0.6, 0.4, 1)';
      place(el, target, 0, `transform ${duration}ms ${curve}, opacity ${duration}ms ${curve}`);

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        el.removeEventListener('transitionend', onTransitionEnd);
        leaving = false;
        optsRef.current.onCommit(dir);
      };
      const onTransitionEnd = (event: TransitionEvent) => {
        if (event.target === el && event.propertyName === 'transform') finish();
      };
      el.addEventListener('transitionend', onTransitionEnd);
      window.setTimeout(finish, duration + 60); // in case transitionend never comes
    };

    const onStart = (event: TouchEvent) => {
      if (leaving) return;
      if (optsRef.current.enabled === false || event.touches.length !== 1) {
        reset();
        return;
      }
      const touch = event.touches[0];
      if (!touch) return;
      if (touch.clientX < EDGE_GUARD || touch.clientX > window.innerWidth - EDGE_GUARD) return;
      if (startedInHorizontalScroller(event.target, el)) return;
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
      active = false;
      samples = [{ x: touch.clientX, t: event.timeStamp }];
    };

    const onMove = (event: TouchEvent) => {
      if (!tracking) return;
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (!active) {
        // Once a mostly vertical intent shows, hand the gesture back to the scroller.
        if (Math.abs(dy) > ACTIVATE && Math.abs(dy) >= Math.abs(dx)) {
          tracking = false;
          return;
        }
        if (Math.abs(dx) > ACTIVATE && Math.abs(dx) > Math.abs(dy)) active = true;
        else return;
      }
      if (event.cancelable) event.preventDefault(); // lock the axis: no vertical scroll mid-swipe
      samples.push({ x: touch.clientX, t: event.timeStamp });
      if (samples.length > 12) samples.shift();
      const dir: SwipeDirection = dx < 0 ? 'next' : 'prev';
      if (optsRef.current.hasNeighbor(dir)) {
        place(el, dx, opacityAt(dx), 'none');
      } else {
        // Past the first/last tab the pull eases toward RUBBER_LIMIT and never hits a wall.
        const pull = Math.sign(dx) * RUBBER_LIMIT * (1 - Math.exp(-Math.abs(dx) / RUBBER_LIMIT));
        place(el, pull, 1, 'none');
      }
    };

    const onEnd = (event: TouchEvent) => {
      if (!active) {
        reset();
        return;
      }
      const touch = event.changedTouches[0];
      if (event.cancelable) event.preventDefault(); // swallow the click that would follow the drag
      if (!touch) {
        springBack();
        reset();
        return;
      }
      samples.push({ x: touch.clientX, t: event.timeStamp });
      const dx = touch.clientX - startX;
      const velocity = releaseVelocity();
      const dir: SwipeDirection = dx < 0 ? 'next' : 'prev';
      // A flick counts only when it still moves the way the screen was dragged.
      const flick =
        Math.abs(velocity) >= FLICK_SPEED &&
        Math.sign(velocity) === Math.sign(dx) &&
        Math.abs(dx) >= FLICK_MIN;
      const far = Math.abs(dx) >= commitDistance(width());
      if ((far || flick) && optsRef.current.hasNeighbor(dir)) throwOut(dir, dx, velocity);
      else springBack();
      reset();
    };

    const onCancel = () => {
      if (active) springBack();
      reset();
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd, { passive: false });
    el.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onCancel);
    };
  }, [ref]);
}
