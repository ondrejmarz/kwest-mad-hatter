import { DEFAULT_GROUP_SETTINGS, type GroupDraft, type GroupSetup } from '../../../domain/group';
import {
  fromSettingsForm,
  type SettingsForm,
  toSettingsForm,
} from '../../admin/settings/settingsForm';

/** What the founding wizard has gathered so far (spec 4). */
export interface WizardState {
  readonly terms: string;
  readonly name: string;
  readonly slug: string;
  /** Once the slug is typed by hand, the name no longer rewrites it. */
  readonly slugEdited: boolean;
  readonly code: string;
  readonly settings: SettingsForm;
  /** The group to copy, picked on the copy step. */
  readonly copyFrom: string | null;
  readonly taskIds: readonly string[];
  readonly rewardIds: readonly string[];
}

export const initialWizardState = (code: string): WizardState => ({
  terms: '',
  name: '',
  slug: '',
  slugEdited: false,
  code,
  settings: toSettingsForm(DEFAULT_GROUP_SETTINGS),
  copyFrom: null,
  taskIds: [],
  rewardIds: [],
});

export const draftOf = (state: WizardState): GroupDraft => ({
  terms: state.terms,
  name: state.name,
  slug: state.slug,
  playerCode: state.code,
  settings: fromSettingsForm(state.settings),
});

/** The plan the group doc carries until it is filled: a copy, or the library items picked. */
export const setupOf = (state: WizardState, copying: boolean): GroupSetup =>
  copying && state.copyFrom !== null
    ? { copyFrom: state.copyFrom, taskIds: [], rewardIds: [] }
    : { copyFrom: null, taskIds: state.taskIds, rewardIds: state.rewardIds };

/**
 * The picks that are still in the library. A selection can outlive what it names: an item deleted,
 * or the library imported anew under new ids while the wizard was open. Counting and planning only
 * what is on offer keeps the summary honest and the plan copyable.
 */
export const keepOffered = (
  state: WizardState,
  taskIds: ReadonlySet<string>,
  rewardIds: ReadonlySet<string>,
): WizardState => ({
  ...state,
  taskIds: state.taskIds.filter((id) => taskIds.has(id)),
  rewardIds: state.rewardIds.filter((id) => rewardIds.has(id)),
});
