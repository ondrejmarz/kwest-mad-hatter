import type { DomainError } from '../../domain/errors';
import type { TranslationKey, TranslationParams } from '../../i18n/translate';

/**
 * The message for a proposal that could not be sent or decided (spec 5), as arguments for `t`:
 * what is wrong with it, that it is gone meanwhile, or that it needs the network.
 */
export function proposalErrorKey(error: DomainError): [TranslationKey, TranslationParams?] {
  switch (error.code) {
    case 'PROPOSAL_NAME_REQUIRED':
      return ['proposalErrors.nameRequired'];
    case 'PROPOSAL_TOO_LONG':
      return ['proposalErrors.tooLong', { max: error.max }];
    case 'PROPOSAL_PRICE_INVALID':
      return ['proposalErrors.priceInvalid'];
    case 'PROPOSAL_SLOTS_FULL':
      return ['proposals.slotsFull'];
    case 'PROPOSAL_GONE':
      return ['proposalErrors.gone'];
    case 'REASON_REQUIRED':
      return ['proposalErrors.reasonRequired'];
    case 'REASON_TOO_LONG':
      return ['proposalErrors.reasonTooLong', { max: error.max }];
    case 'REQUIRES_ONLINE':
      return ['proposalErrors.offline'];
    default:
      return ['proposalErrors.invalid'];
  }
}
