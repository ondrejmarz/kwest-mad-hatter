import { useTranslation } from '../../../i18n/LocaleProvider';
import { StepTrail as Trail } from '../../../ui/StepTrail';

import { STEP_LABELS, WIZARD_STEPS, type WizardMode, type WizardStep } from './wizardSteps';

/** The founding wizard's steps in a row under its heading, the current one in the accent colour. */
export function StepTrail({ mode, step }: { mode: WizardMode; step: WizardStep }) {
  const { t } = useTranslation();
  const steps = WIZARD_STEPS[mode];
  return (
    <Trail
      labels={steps.map((candidate) => t(STEP_LABELS[candidate]))}
      current={steps.indexOf(step)}
    />
  );
}
