import { useTranslation } from '../i18n/LocaleProvider';
import { cx } from '../lib/cx';
import { useUpsideDown } from '../platform/orientation/useUpsideDown';

/** A phone's outline with the app's mark on its screen, turning upright on its own. */
function TurningPhone({ motion }: { motion: 'rotate-upright' | 'flip-upright' }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        'flex h-28 w-16 items-center justify-center rounded-inner border-[3px] border-content/70',
        motion,
      )}
    >
      <img src="/pwa-192x192.png" alt="" className="h-10 w-10" />
    </div>
  );
}

/**
 * Covers the app while the phone is not upright (spec 15). The manifest pins an installed app to
 * portrait, but a browser and iOS let it turn, so a phone held sideways (pure CSS,
 * `.orientation-gate` in `index.css`: a short, coarse-pointer landscape screen) gets the app's mark
 * on a phone that turns upright, and the ask to turn it. Held upside down, it asks the player to turn
 * the phone back, written the right way up for them when the screen itself did not turn.
 */
export function OrientationGate() {
  const { t } = useTranslation();
  const upsideDown = useUpsideDown();
  return (
    <>
      <div className="orientation-gate fixed inset-0 z-[100] flex-col items-center justify-center gap-5 bg-surface p-8 text-center">
        <TurningPhone motion="rotate-upright" />
        <div>
          <p className="text-lg font-semibold text-content">{t('orientation.landscape')}</p>
          <p className="mt-1 text-sm text-content-muted">{t('orientation.landscapeHint')}</p>
        </div>
      </div>
      {upsideDown !== 'no' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-surface p-8 text-center">
          <div
            className={cx(
              'flex flex-col items-center gap-5',
              upsideDown === 'device' && 'rotate-180',
            )}
          >
            <TurningPhone motion="flip-upright" />
            <div>
              <p className="text-lg font-semibold text-content">{t('orientation.upsideDown')}</p>
              <p className="mt-1 text-sm text-content-muted">{t('orientation.upsideDownHint')}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
