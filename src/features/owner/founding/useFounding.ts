import { useCallback, useState } from 'react';

import { db } from '../../../data/firebase';
import { type FillResult, finishGroup, fillGroup } from '../../../data/groupSetup';
import { createGroup } from '../../../data/transactions/createGroup';
import type { DomainError } from '../../../domain/errors';
import type { GroupDraft, GroupSetup } from '../../../domain/group';
import type { OrganizerInvite } from '../../../domain/organizers';
import { useSession } from '../../session';

export interface Founding {
  /** The group written so far, once its doc is in. */
  readonly slug: string | null;
  readonly busy: boolean;
  readonly error: DomainError | null;
  /** The first organizer invite, once the founding is done. */
  readonly invite: OrganizerInvite | null;
  /** What this device copied into the group, over every try. */
  readonly filled: FillResult | null;
  /** Writes the group doc, then fills it and finishes it. */
  readonly found: (draft: GroupDraft, setup: GroupSetup) => Promise<void>;
  /** Fills a group already written and finishes it: a retry, or a founding cut off before. */
  readonly finish: (slug: string) => Promise<void>;
}

/**
 * Running a founding (spec 4): the group doc, then its copies in batches, then the plan cleared
 * with the first organizer invite. A failure stops where it is; `finish` picks it up again, since
 * filling copies only what is still missing.
 */
export function useFounding(): Founding {
  const { uid } = useSession();
  const [slug, setSlug] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DomainError | null>(null);
  const [invite, setInvite] = useState<OrganizerInvite | null>(null);
  const [filled, setFilled] = useState<FillResult | null>(null);

  const complete = useCallback(
    async (target: string): Promise<void> => {
      if (uid === null) return;
      const filled = await fillGroup(db, target);
      if (!filled.ok) {
        setError(filled.error);
        return;
      }
      const { tasks, rewards, lost } = filled.value;
      setFilled((prev) =>
        prev === null
          ? filled.value
          : { tasks: prev.tasks + tasks, rewards: prev.rewards + rewards, lost },
      );
      const done = await finishGroup(db, uid, target);
      if (done.ok) setInvite(done.value);
      else setError(done.error);
    },
    [uid],
  );

  const finish = useCallback(
    async (target: string): Promise<void> => {
      if (busy) return;
      setBusy(true);
      setError(null);
      setSlug(target);
      await complete(target);
      setBusy(false);
    },
    [busy, complete],
  );

  const found = useCallback(
    async (draft: GroupDraft, setup: GroupSetup): Promise<void> => {
      if (busy) return;
      setBusy(true);
      setError(null);
      const created = await createGroup(db, draft, setup);
      if (created.ok) {
        setSlug(created.value.slug);
        await complete(created.value.slug);
      } else {
        setError(created.error);
      }
      setBusy(false);
    },
    [busy, complete],
  );

  return { slug, busy, error, invite, filled, found, finish };
}
