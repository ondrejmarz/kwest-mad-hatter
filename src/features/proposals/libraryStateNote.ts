import type { LibraryState } from '../../domain/libraryProposal';
import type { TranslationKey, TranslationParams } from '../../i18n/translate';

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/**
 * The organizer's line on where a group's own item stands with the library (spec 5), if anywhere.
 * An item in the library says so already, with "Úkol pochází z hlavní knihovny." (`originNotes`),
 * since approving a proposal makes the group's item a copy of the library's.
 */
export function libraryStateNote(state: LibraryState, t: Translate): string | null {
  switch (state.status) {
    case 'library':
      return null;
    case 'proposed':
      return t('library.stateProposed');
    case 'rejected':
      return t('library.stateRejected', { reason: state.note });
    case 'none':
      return null;
  }
}
