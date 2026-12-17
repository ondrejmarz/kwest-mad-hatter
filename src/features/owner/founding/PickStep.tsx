import { useMemo } from 'react';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { EmptyState } from '../../../ui/EmptyState';
import { Spinner } from '../../../ui/Spinner';
import {
  type LibraryKind,
  LibraryPicker,
  type LibraryState,
  rewardListItem,
  taskListItem,
} from '../../library';

const NOTHING_OWNED: ReadonlySet<string> = new Set();

/** "Úkoly" and "Odměny" (spec 4): what the new group takes from the library. */
export function PickStep({
  kind,
  library,
  selected,
  onChange,
  onNext,
}: {
  kind: LibraryKind;
  library: LibraryState;
  selected: readonly string[];
  onChange: (selected: readonly string[]) => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const state = kind === 'tasks' ? library.tasks : library.rewards;
  const items = useMemo(() => {
    if (kind === 'tasks') {
      return library.tasks.status === 'ready' ? library.tasks.data.map(taskListItem) : [];
    }
    return library.rewards.status === 'ready' ? library.rewards.data.map(rewardListItem) : [];
  }, [kind, library.tasks, library.rewards]);

  if (state.status === 'loading') {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    );
  }
  if (state.status === 'error') {
    return <EmptyState title={t('common.somethingWrong')} description={t('common.retry')} />;
  }
  return (
    <>
      <LibraryPicker
        kind={kind}
        items={items}
        owned={NOTHING_OWNED}
        selected={selected}
        onChange={onChange}
      />
      <Button onClick={onNext}>{t('founding.next')}</Button>
    </>
  );
}
