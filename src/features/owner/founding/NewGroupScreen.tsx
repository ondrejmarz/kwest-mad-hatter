import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { groupSettingsOf } from '../../../domain/group';
import { useTranslation } from '../../../i18n/LocaleProvider';
import { randomCode } from '../../../platform/random/randomCode';
import { SubScreen } from '../../../ui/SubScreen';
import { toSettingsForm } from '../../admin/settings/settingsForm';
import { useLibrary } from '../../library';
import { groupErrorKey } from '../groupErrorKey';
import { OwnerGate } from '../OwnerGate';
import { useOwnerGroups } from '../useOwnerGroups';

import { BasicsStep } from './BasicsStep';
import { CopyStep } from './CopyStep';
import { FoundingStatus } from './FoundingStatus';
import { PickStep } from './PickStep';
import { SettingsStep } from './SettingsStep';
import { StepTrail } from './StepTrail';
import { SummaryStep } from './SummaryStep';
import { useFounding } from './useFounding';
import { draftOf, initialWizardState, keepOffered, setupOf, type WizardState } from './wizardState';
import { modeAt, parseStep, type WizardStep } from './wizardSteps';

const PATH = '/owner/new';
const BACK = '/owner';

/**
 * "Nová skupina" (`/owner/new`), the app owner's founding wizard (spec 4): Základ, Nastavení, Úkoly,
 * Odměny, Shrnutí, or instead of the middle three a group to copy. Each step is a history entry
 * (`?step=`), so back steps back; what was typed stays while the wizard is open.
 */
export function NewGroupScreen() {
  return (
    <OwnerGate>
      <NewGroupWizard />
    </OwnerGate>
  );
}

function NewGroupWizard() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const step = parseStep(params.get('step'));
  const { groups } = useOwnerGroups();
  const library = useLibrary();
  const founding = useFounding();
  const [state, setState] = useState<WizardState>(() => initialWizardState(randomCode(6)));
  const [reached, setReached] = useState<ReadonlySet<WizardStep>>(() => new Set(['basics']));
  const [copying, setCopying] = useState(false);

  const routeState = (location.state as { from?: unknown; depth?: unknown } | null) ?? {};
  const depth = typeof routeState.depth === 'number' ? routeState.depth : 0;
  const sources = useMemo(
    () => (groups ?? []).map((group) => group.turnus).filter((turnus) => turnus.setup === null),
    [groups],
  );
  const source = sources.find((turnus) => turnus.id === state.copyFrom) ?? null;
  // Only what the library still holds counts, should it change while the wizard is open.
  const picked = useMemo(() => {
    const active = <T extends { readonly id: string; readonly active: boolean }>(
      items: readonly T[],
    ): ReadonlySet<string> => new Set(items.filter((item) => item.active).map((item) => item.id));
    return keepOffered(
      state,
      active(library.tasks.status === 'ready' ? library.tasks.data : []),
      active(library.rewards.status === 'ready' ? library.rewards.data : []),
    );
  }, [state, library.tasks, library.rewards]);

  // A step not reached in this wizard (a reload, a link) starts it over.
  if (!reached.has(step)) {
    return <Navigate to={PATH} replace state={{ from: routeState.from }} />;
  }

  const change = (patch: Partial<WizardState>): void => setState((prev) => ({ ...prev, ...patch }));
  const goTo = (next: WizardStep): void => {
    setReached((prev) => new Set([...prev, next]));
    void navigate(`${PATH}?step=${next}`, {
      state: { from: `${location.pathname}${location.search}`, depth: depth + 1 },
    });
  };
  // Done: back past every step to the owner's page.
  const leave = (): void => {
    if (typeof routeState.from === 'string') void navigate(-(depth + 1));
    else void navigate(BACK, { replace: true });
  };

  const started = founding.slug !== null || founding.busy;
  const failed = founding.error === null ? null : groupErrorKey(founding.error);
  const foundingError = failed === null ? null : t(failed.key, failed.params);
  const mode = modeAt(step, copying);

  return (
    <SubScreen title={t('owner.newGroup')} backTo={BACK}>
      {!started && <StepTrail mode={mode} step={step} />}
      {started ? (
        <FoundingStatus founding={founding} groupName={state.name} onDone={leave} />
      ) : step === 'basics' ? (
        <BasicsStep
          state={state}
          takenSlugs={(groups ?? []).map((group) => group.turnus.id)}
          onChange={change}
          onNext={() => goTo('settings')}
        />
      ) : step === 'settings' ? (
        <SettingsStep
          state={state}
          onChange={change}
          onCopy={() => goTo('copy')}
          onNext={() => {
            setCopying(false);
            goTo('tasks');
          }}
        />
      ) : step === 'copy' ? (
        <CopyStep
          groups={sources}
          selected={state.copyFrom}
          onSelect={(copyFrom) => change({ copyFrom })}
          onNext={() => {
            setCopying(true);
            goTo('summary');
          }}
        />
      ) : step === 'tasks' || step === 'rewards' ? (
        <PickStep
          // A picker of its own per kind: the tasks' view and search mean nothing for rewards.
          key={step}
          kind={step}
          library={library}
          selected={step === 'tasks' ? picked.taskIds : picked.rewardIds}
          onChange={(ids) => change(step === 'tasks' ? { taskIds: ids } : { rewardIds: ids })}
          onNext={() => goTo(step === 'tasks' ? 'rewards' : 'summary')}
        />
      ) : (
        <SummaryStep
          state={picked}
          copyName={copying ? (source?.name ?? null) : null}
          error={foundingError}
          onFound={() => {
            // A copy takes its source's settings; the plan names what the group is to receive.
            const draft = draftOf(
              copying && source !== null
                ? { ...picked, settings: toSettingsForm(groupSettingsOf(source)) }
                : picked,
            );
            void founding.found(draft, setupOf(picked, copying));
          }}
        />
      )}
    </SubScreen>
  );
}
