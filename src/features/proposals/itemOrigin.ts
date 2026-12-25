import type { ItemSource, ProposedBy } from '../../domain/types';
import type { TranslationKey, TranslationParams } from '../../i18n/translate';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/**
 * Where a group's task or reward came from (spec 4, 5), as its sheet says it: a copy from the
 * library, edited in the group or not, and whoever thought it up, a player whose proposal it was or
 * the organizer who made it. An item of the group's own with no author says nothing.
 */
export function originNotes(
  item: ItemSource & { readonly proposedBy: ProposedBy | null },
  kind: 'task' | 'reward',
  t: Translate,
): readonly string[] {
  const notes: string[] = [];
  if (item.origin === 'library') {
    notes.push(
      t(
        kind === 'task'
          ? item.modified
            ? 'library.origin.taskModified'
            : 'library.origin.task'
          : item.modified
            ? 'library.origin.rewardModified'
            : 'library.origin.reward',
      ),
    );
  }
  if (item.proposedBy !== null) {
    notes.push(
      t(kind === 'task' ? 'library.origin.taskAuthor' : 'library.origin.rewardAuthor', {
        name: item.proposedBy.playerName,
      }),
    );
  }
  return notes;
}
