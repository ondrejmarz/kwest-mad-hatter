import { useTranslation } from '../../../i18n/LocaleProvider';
import { cx } from '../../../lib/cx';

import { STEP_LABELS, WIZARD_STEPS, type WizardMode, type WizardStep } from './wizardSteps';

/** The wizard's steps in a row under its heading, the current one in the accent colour. */
export function StepTrail({ mode, step }: { mode: WizardMode; step: WizardStep }) {
  const { t } = useTranslation();
  const steps = WIZARD_STEPS[mode];
  return (
    <ol className="-mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {steps.map((candidate, index) => (
        <li
          key={candidate}
          aria-current={candidate === step ? 'step' : undefined}
          className={cx(candidate === step ? 'font-semibold text-accent' : 'text-content-muted')}
        >
          {index + 1}. {t(STEP_LABELS[candidate])}
        </li>
      ))}
    </ol>
  );
}
