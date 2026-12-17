import { Chip } from '../../../ui/Chip';

/** The evaluation's steps as a row of numbered chips, the current one highlighted. */
export function WizardSteps({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <ol className="flex flex-wrap gap-2">
      {steps.map((label, index) => (
        <li key={label} aria-current={index === current ? 'step' : undefined}>
          <Chip tone={index === current ? 'accent' : 'muted'}>
            {index + 1}. {label}
          </Chip>
        </li>
      ))}
    </ol>
  );
}
