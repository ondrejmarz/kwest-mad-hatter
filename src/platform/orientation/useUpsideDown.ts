import { useEffect, useState } from 'react';

/**
 * Whether the phone is held upside down: `screen` when the system turned the screen with it, `device`
 * when only the phone turned and the screen did not (most phones never turn it), or `no`.
 */
export type UpsideDown = 'no' | 'screen' | 'device';

/** How long the phone must stay upside down before it counts, so a passing tilt never flashes. */
const HOLD_MS = 700;

function screenTurned(): boolean {
  return window.screen.orientation?.type === 'portrait-secondary';
}

/**
 * Tells when the phone is held upside down. The system's own turn shows in the screen orientation;
 * a phone whose screen stays put is told by its motion sensor (the top pointing down while upright
 * enough, not lying flat). Where the sensor needs a permission (iOS) or is missing, only the
 * system's turn counts.
 */
export function useUpsideDown(): UpsideDown {
  const [state, setState] = useState<UpsideDown>('no');
  useEffect(() => {
    let sensed = false;
    let timer = 0;
    const update = (): void => {
      const next: UpsideDown = screenTurned() ? 'screen' : sensed ? 'device' : 'no';
      window.clearTimeout(timer);
      if (next === 'no') setState('no');
      else timer = window.setTimeout(() => setState(next), HOLD_MS);
    };
    const onTilt = (event: DeviceOrientationEvent): void => {
      const beta = event.beta;
      const now = beta !== null && beta < -45 && beta > -135;
      if (now !== sensed) {
        sensed = now;
        update();
      }
    };
    const orientation = window.screen.orientation;
    orientation?.addEventListener('change', update);
    window.addEventListener('deviceorientation', onTilt);
    update();
    return () => {
      window.clearTimeout(timer);
      orientation?.removeEventListener('change', update);
      window.removeEventListener('deviceorientation', onTilt);
    };
  }, []);
  return state;
}
