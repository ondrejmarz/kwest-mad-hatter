import type { DomainError } from '../../domain/errors';
import type { TranslationKey } from '../../i18n/translate';

/** What the new group form says to a failed draft or write (spec 2). */
export function groupErrorKey(error: DomainError): {
  key: TranslationKey;
  params?: Record<string, number>;
} {
  switch (error.code) {
    case 'GROUP_NAME_REQUIRED':
      return { key: 'owner.errors.nameRequired' };
    case 'GROUP_NAME_TOO_LONG':
      return { key: 'owner.errors.nameTooLong', params: { max: error.max } };
    case 'GROUP_SLUG_INVALID':
      return { key: 'owner.errors.slugInvalid' };
    case 'GROUP_SLUG_TAKEN':
      return { key: 'owner.errors.slugTaken' };
    case 'GROUP_CODE_TOO_SHORT':
      return { key: 'admin.codeTooShort', params: { min: error.min } };
    case 'GROUP_CODE_INVALID':
      return { key: 'owner.errors.codeInvalid' };
    case 'GROUP_SETTINGS_INVALID':
      return { key: 'turnusSettings.invalid' };
    case 'GROUP_UNREADABLE':
      return { key: 'owner.errors.groupUnreadable' };
    default:
      return { key: 'owner.failed' };
  }
}
