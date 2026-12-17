import { useState } from 'react';

import { useTranslation } from '../../../i18n/LocaleProvider';
import { Button } from '../../../ui/Button';
import { ChoicePills } from '../../../ui/ChoicePills';
import { FormError } from '../../../ui/FormError';
import { TextArea } from '../../../ui/TextArea';

export type ImportKind = 'tasks' | 'rewards';

/** What a pasted table would do: how many rows it has, how many are new, how many change an item. */
export interface ImportPreview {
  readonly rows: number;
  readonly created: number;
  readonly updated: number;
}

/**
 * Where an import goes: a group's catalog (spec 10) or the library (spec 4). `apply` answers
 * `null` when the write failed.
 */
export interface ImportTarget {
  readonly preview: (kind: ImportKind, text: string) => ImportPreview;
  readonly apply: (
    kind: ImportKind,
    text: string,
  ) => Promise<{ readonly created: number; readonly updated: number } | null>;
}

/** TSV import with a live preview (spec 10): counts of new vs. updated before applying. */
export function CatalogImport({ target }: { target: ImportTarget }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<ImportKind>('tasks');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ created: number; updated: number } | null>(null);
  const [failed, setFailed] = useState(false);

  const isTasks = tab === 'tasks';
  const preview = target.preview(tab, text);

  const switchTab = (next: ImportKind): void => {
    setTab(next);
    setText('');
    setDone(null);
    setFailed(false);
  };

  const apply = async (): Promise<void> => {
    setBusy(true);
    setDone(null);
    setFailed(false);
    const result = await target.apply(tab, text);
    setBusy(false);
    if (result === null) {
      setFailed(true);
      return;
    }
    setDone(result);
    setText('');
  };

  return (
    // Frameless — it always lives inside a card, which provides the frame.
    <div className="flex flex-col gap-3">
      <h2 className="font-semibold text-content">{t('catalog.importTitle')}</h2>
      <ChoicePills
        ariaLabel={t('catalog.importTitle')}
        options={[
          { id: 'tasks', label: t('catalog.tabTasks') },
          { id: 'rewards', label: t('catalog.tabRewards') },
        ]}
        selected={[tab]}
        max={1}
        // A tap on the chosen one would leave none; one of the two is always picked.
        onChange={(next) => {
          const picked = next[0];
          if (picked !== undefined) switchTab(picked);
        }}
      />
      <p className="text-xs text-content-muted">
        {isTasks ? t('catalog.taskColumns') : t('catalog.rewardColumns')}
      </p>
      <TextArea
        code
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t('catalog.importHint')}
      />
      {preview.rows > 0 && (
        <p className="text-sm text-content-muted">
          {t('catalog.preview', { created: preview.created, updated: preview.updated })}
        </p>
      )}
      {done !== null && (
        <p className="text-sm text-success">
          {t('catalog.done', { created: done.created, updated: done.updated })}
        </p>
      )}
      <FormError message={failed ? t('library.failed') : null} />
      <Button onClick={() => void apply()} disabled={busy || preview.rows === 0}>
        {t('catalog.apply')}
      </Button>
    </div>
  );
}
