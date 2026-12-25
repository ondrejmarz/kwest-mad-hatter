/**
 * Expected failures are values, not exceptions (spec 15.5). Every domain function
 * that can fail returns `Result<T, DomainError>`. The i18n layer maps each code to
 * a localized sentence via a total `Record<DomainError['code'], …>`, so adding a
 * code without a translation fails typecheck.
 */
export type DomainError =
  | { readonly code: 'INSUFFICIENT_COINS'; readonly needed: number; readonly available: number }
  | { readonly code: 'TASK_ALREADY_USED_BY_PLAYER' }
  | { readonly code: 'TASK_INACTIVE' }
  | { readonly code: 'TASK_CATEGORY_CLOSED' }
  | { readonly code: 'TASK_TAKEN_TODAY'; readonly byPlayerName: string }
  | { readonly code: 'SAME_DAY_SOLO_ONLY' }
  | { readonly code: 'TASK_SWITCH_DISABLED' }
  | { readonly code: 'DAY_LOCKED' }
  | { readonly code: 'REWARD_INACTIVE' }
  | { readonly code: 'BID_BELOW_MINIMUM'; readonly min: number }
  | { readonly code: 'REWARD_EXCLUSIVE_TAKEN'; readonly byPlayerName: string }
  | { readonly code: 'TOO_MANY_ACTIVE_REWARDS'; readonly max: number }
  | { readonly code: 'CANNOT_TARGET_SELF' }
  | { readonly code: 'TARGET_COUNT_OUT_OF_RANGE'; readonly min: number; readonly max: number }
  | { readonly code: 'TARGET_AT_PUNISH_LIMIT'; readonly max: number }
  | { readonly code: 'PARTNER_REQUIRED' }
  | { readonly code: 'PARTNER_IS_SELF' }
  | { readonly code: 'NOT_RESERVATION_MEMBER' }
  | { readonly code: 'NOT_IN_PAIR' }
  | { readonly code: 'PLAYER_NOT_APPROVED' }
  | { readonly code: 'PLAYER_ALREADY_CLAIMED' }
  | { readonly code: 'WRONG_PIN' }
  | { readonly code: 'INVALID_CODE' }
  | { readonly code: 'GROUP_NAME_REQUIRED' }
  | { readonly code: 'GROUP_NAME_TOO_LONG'; readonly max: number }
  | { readonly code: 'GROUP_SLUG_INVALID' }
  | { readonly code: 'GROUP_SLUG_TAKEN' }
  | { readonly code: 'GROUP_CODE_TOO_SHORT'; readonly min: number }
  | { readonly code: 'GROUP_CODE_INVALID' }
  | { readonly code: 'GROUP_SETTINGS_INVALID' }
  | { readonly code: 'GROUP_UNREADABLE' }
  | { readonly code: 'CLAIM_LOCKED_OUT'; readonly retryAfterMs: number }
  | { readonly code: 'REQUIRES_ONLINE' }
  | { readonly code: 'NOT_AN_ADJUSTMENT' }
  | { readonly code: 'ADJUSTMENT_ALREADY_REVERTED' }
  | { readonly code: 'ADJUSTMENT_IS_REVERT' }
  | { readonly code: 'NOTHING_TO_REVERT' }
  | { readonly code: 'TOO_MANY_PLAYERS'; readonly max: number }
  | { readonly code: 'POLL_TITLE_REQUIRED' }
  | { readonly code: 'POLL_TOO_FEW_OPTIONS'; readonly min: number }
  | { readonly code: 'POLL_TOO_MANY_OPTIONS'; readonly max: number }
  | { readonly code: 'POLL_DUPLICATE_OPTION'; readonly option: string }
  | { readonly code: 'POLL_DEADLINE_PAST' }
  | { readonly code: 'POLL_HAS_VOTES' }
  | { readonly code: 'POLL_CLOSED' }
  | { readonly code: 'POLL_CHOICE_REQUIRED' }
  | { readonly code: 'POLL_SINGLE_CHOICE' }
  | { readonly code: 'POLL_INVALID_CHOICE' }
  | { readonly code: 'PROPOSAL_NAME_REQUIRED' }
  | { readonly code: 'PROPOSAL_TOO_LONG'; readonly max: number }
  | { readonly code: 'PROPOSAL_PRICE_INVALID' }
  | { readonly code: 'PROPOSAL_INVALID' }
  | { readonly code: 'PROPOSAL_SLOTS_FULL'; readonly max: number }
  | { readonly code: 'PROPOSAL_GONE' }
  | { readonly code: 'REASON_REQUIRED' }
  | { readonly code: 'REASON_TOO_LONG'; readonly max: number };

export type DomainErrorCode = DomainError['code'];
