import { useId } from 'react';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { Icon } from '../../../ui/Icon';
import { TextInput } from '../../../ui/TextInput';

import { cleanAmount, type CoinFormValue } from './coinForm';

/**
 * The fields of a coin change (spec 9.4): a minus and a plus that set the sign, the amount after
 * them, and the reason. The caller shows what the change does and the button that makes it.
 */
export function CoinAdjustFields({
  value,
  onChange,
}: {
  value: CoinFormValue;
  onChange: (value: CoinFormValue) => void;
}) {
  const { t } = useTranslation();
  const amountLabelId = useId();
  const set = (patch: Partial<CoinFormValue>): void => onChange({ ...value, ...patch });
  const removing = value.direction === 'remove';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span id={amountLabelId} className="text-sm font-medium text-content-muted">
          {t('coinAdjust.amount')}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="icon"
            variant={removing ? 'danger' : 'secondary'}
            aria-label={t('coinAdjust.remove')}
            aria-pressed={removing}
            onClick={() => set({ direction: 'remove' })}
          >
            <Icon name="minus" className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant={removing ? 'secondary' : 'primary'}
            aria-label={t('coinAdjust.add')}
            aria-pressed={!removing}
            onClick={() => set({ direction: 'add' })}
          >
            <Icon name="plus" className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <TextInput
              aria-labelledby={amountLabelId}
              value={value.amount}
              onChange={(event) => set({ amount: cleanAmount(event.target.value) })}
              inputMode="numeric"
              placeholder="0"
              autoComplete="off"
            />
          </div>
        </div>
      </div>
      <TextInput
        label={t('coinAdjust.reason')}
        value={value.reason}
        onChange={(event) => set({ reason: event.target.value })}
        maxLength={120}
      />
    </div>
  );
}
