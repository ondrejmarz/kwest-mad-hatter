import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { db } from '../../data/firebase';
import { closePoll, createPoll, deletePoll, updatePoll } from '../../data/pollAdmin';
import type { PollDoc } from '../../data/schemas/poll';
import { PollId } from '../../domain/ids';
import {
  isPollOpen,
  MAX_POLL_OPTIONS,
  MIN_POLL_OPTIONS,
  validatePollDraft,
} from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Checkbox } from '../../ui/Checkbox';
import { FormError } from '../../ui/FormError';
import { Icon } from '../../ui/Icon';
import { SubScreen } from '../../ui/SubScreen';
import { TextInput } from '../../ui/TextInput';
import { useGoBack } from '../../ui/useGoBack';
import { usePlayers, useSession } from '../session';

import { usePolls } from './PollsProvider';
import { fromDateTimeInput, pollErrorMessage, toDateTimeInput } from './pollText';
import { useBallots } from './useBallots';

const AREA =
  'min-h-20 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-content outline-none focus:border-accent';

const BACK = '/board';

/**
 * "Nová anketa" (`/board/polls/new`) and "Upravit anketu" (`/board/polls/:pollId/edit`), an
 * organizer's screens. A poll that is gone goes back to the board.
 */
export function PollEditorScreen() {
  const { t } = useTranslation();
  const { pollId } = useParams();
  const { role } = useSession();
  const { polls, loaded, now } = usePolls();
  const creating = pollId === undefined;
  const poll = creating ? null : (polls.find((candidate) => candidate.id === pollId) ?? null);
  if (role !== 'admin' || (!creating && loaded && poll === null)) {
    return <Navigate to={BACK} replace />;
  }
  return (
    <SubScreen
      title={t(creating ? 'polls.newPoll' : 'polls.editPoll')}
      backTo={BACK}
      loading={!creating && poll === null}
    >
      {(creating || poll !== null) && (
        <Card>
          <PollEditor poll={poll} open={poll === null || isPollOpen(poll, now)} />
        </Card>
      )}
    </SubScreen>
  );
}

/**
 * The organizer's poll form: a question, an optional description, two to ten options,
 * single or multiple choice, anonymous or public, and an optional end. Editing an existing poll also
 * ends the vote early or deletes the poll with its votes; a finished poll keeps its end. Once anyone voted, the options, the choice
 * type and anonymity stay as they are, since the ballots refer to them.
 */
function PollEditor({
  poll,
  open,
}: {
  /** The poll to edit; null creates a new one. */
  poll: PollDoc | null;
  /** Whether the edited poll still takes votes. */
  open: boolean;
}) {
  const { t } = useTranslation();
  const goBack = useGoBack(BACK);
  const { turnus } = useSession();
  const playersState = usePlayers();
  const ballotsState = useBallots(poll?.id ?? PollId(''), poll !== null);
  const hasVotes = ballotsState.status === 'ready' && ballotsState.data.length > 0;
  // Until the ballots are known, an existing poll's options are treated as taken.
  const locked = poll !== null && (ballotsState.status !== 'ready' || hasVotes);

  const [title, setTitle] = useState(poll?.title ?? '');
  const [description, setDescription] = useState(poll?.description ?? '');
  const [options, setOptions] = useState<readonly string[]>(
    poll !== null ? poll.options : Array.from({ length: MIN_POLL_OPTIONS }, () => ''),
  );
  const [multiple, setMultiple] = useState(poll?.multiple ?? false);
  const [anonymous, setAnonymous] = useState(poll?.anonymous ?? true);
  const [deadline, setDeadline] = useState(toDateTimeInput(poll?.deadline ?? null));
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  // An error is about what was filled in; changing anything takes it away.
  const edited =
    <T,>(set: (value: T) => void) =>
    (value: T): void => {
      setError(null);
      set(value);
    };
  const setOption = (index: number, value: string): void =>
    edited(setOptions)(options.map((option, at) => (at === index ? value : option)));

  // Like the catalog editors, a saved poll goes straight to the local cache and syncs once online.
  const saveAndClose = (action: Promise<void>): void => {
    void action.catch(() => undefined);
    goBack();
  };

  const save = (): void => {
    if (turnus === null || busy) return;
    const checked = validatePollDraft(
      {
        title,
        description,
        options,
        multiple,
        anonymous,
        // A finished poll keeps its end; the field is not offered.
        deadline: open ? fromDateTimeInput(deadline) : (poll?.deadline ?? null),
      },
      Date.now(),
      poll !== null ? { poll, hasVotes: locked } : null,
    );
    if (!checked.ok) {
      const message = pollErrorMessage(checked.error);
      setError(t(message.key, message.params));
      return;
    }
    saveAndClose(
      poll === null
        ? createPoll(db, turnus.id, checked.value)
        : updatePoll(db, turnus.id, poll.id, checked.value),
    );
  };

  const end = (): void => {
    if (turnus === null || poll === null || busy) return;
    saveAndClose(closePoll(db, turnus.id, poll.id));
  };

  const remove = (): void => {
    if (turnus === null || poll === null || busy) return;
    const playerIds = playersState.status === 'ready' ? playersState.data.map((p) => p.id) : [];
    // Deleting lists the ballots first, so it needs the connection and waits for it.
    setBusy(true);
    deletePoll(db, turnus.id, poll.id, playerIds).then(goBack, () => {
      setBusy(false);
      setError(t('entry.offline'));
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <TextInput
        label={t('polls.titleLabel')}
        value={title}
        onChange={(event) => edited(setTitle)(event.target.value)}
        {...(poll === null ? { autoFocus: true } : {})}
      />
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-content-muted">
          {t('polls.descriptionLabel')}
        </span>
        <textarea
          value={description}
          onChange={(event) => edited(setDescription)(event.target.value)}
          className={AREA}
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-content-muted">{t('polls.optionsLabel')}</span>
        {options.map((option, index) => (
          <div key={index} className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <TextInput
                value={option}
                disabled={locked}
                placeholder={t('polls.optionPlaceholder', { number: index + 1 })}
                onChange={(event) => setOption(index, event.target.value)}
              />
            </div>
            {!locked && options.length > MIN_POLL_OPTIONS && (
              <button
                type="button"
                aria-label={t('polls.removeOption')}
                onClick={() => edited(setOptions)(options.filter((_, at) => at !== index))}
                className="tap-target flex shrink-0 items-center justify-center text-content-muted"
              >
                <Icon name="close" className="h-5 w-5" />
              </button>
            )}
          </div>
        ))}
        {!locked && options.length < MAX_POLL_OPTIONS && (
          <Button variant="secondary" onClick={() => edited(setOptions)([...options, ''])}>
            {t('polls.addOption')}
          </Button>
        )}
      </div>

      <Checkbox
        label={t('polls.multiple')}
        detail={t('polls.multipleDetail')}
        checked={multiple}
        disabled={locked}
        onChange={edited(setMultiple)}
      />
      <Checkbox
        label={t('polls.anonymous')}
        detail={t('polls.anonymousDetail')}
        checked={anonymous}
        disabled={locked}
        onChange={edited(setAnonymous)}
      />
      {locked && hasVotes && <p className="text-xs text-content-muted">{t('polls.locked')}</p>}

      {open && (
        <TextInput
          type="datetime-local"
          label={t('polls.deadlineLabel')}
          value={deadline}
          onChange={(event) => edited(setDeadline)(event.target.value)}
        />
      )}

      <FormError message={error} />
      <Button onClick={save} disabled={busy}>
        {t(poll === null ? 'polls.create' : 'polls.save')}
      </Button>

      {poll !== null && (
        <div className="mt-2 flex flex-col gap-2 border-t border-border pt-4">
          {open && (
            <Button variant="secondary" onClick={end} disabled={busy}>
              {t('polls.close')}
            </Button>
          )}
          {confirmDelete ? (
            <>
              <p className="text-sm text-danger">{t('polls.deleteConfirm')}</p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setConfirmDelete(false)}
                  disabled={busy}
                >
                  {t('polls.cancel')}
                </Button>
                <Button variant="danger" className="flex-1" onClick={remove} disabled={busy}>
                  {t('polls.deleteYes')}
                </Button>
              </div>
            </>
          ) : (
            <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
              {t('polls.delete')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
