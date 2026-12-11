import type { TranslationKey } from '../../../i18n/translate';

/**
 * The founding wizard's steps (spec 4). A group gets its tasks and rewards either picked from the
 * library or copied, with its settings, from a group that exists: the copy takes the place of the
 * settings, tasks and rewards steps.
 */
export type WizardStep = 'basics' | 'settings' | 'copy' | 'tasks' | 'rewards' | 'summary';
export type WizardMode = 'library' | 'copy';

export const WIZARD_STEPS: Record<WizardMode, readonly WizardStep[]> = {
  library: ['basics', 'settings', 'tasks', 'rewards', 'summary'],
  copy: ['basics', 'copy', 'summary'],
};

export const STEP_LABELS: Record<WizardStep, TranslationKey> = {
  basics: 'founding.steps.basics',
  settings: 'founding.steps.settings',
  copy: 'founding.steps.copy',
  tasks: 'founding.steps.tasks',
  rewards: 'founding.steps.rewards',
  summary: 'founding.steps.summary',
};

const ALL = new Set<string>([...WIZARD_STEPS.library, ...WIZARD_STEPS.copy]);

/** The step a URL names (`?step=`), the first one for anything else. */
export const parseStep = (raw: string | null): WizardStep =>
  raw !== null && ALL.has(raw) ? (raw as WizardStep) : 'basics';

/** Which way the wizard is going on a step: the copy step and its summary copy, the rest pick. */
export const modeAt = (step: WizardStep, copying: boolean): WizardMode =>
  step === 'copy' || (step === 'summary' && copying) ? 'copy' : 'library';
