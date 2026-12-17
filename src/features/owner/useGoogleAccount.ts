import { useCallback, useEffect, useState } from 'react';

import {
  currentGoogleAccount,
  type GoogleAccount,
  subscribeGoogleAccount,
} from '../../data/ownerAuth';

/**
 * The Google account this device's user is linked to (spec 2), or `null`. `refresh` re-reads it
 * right after linking, in case the auth listener stays quiet about a link that kept the same user.
 */
export function useGoogleAccount(): readonly [GoogleAccount | null, () => void] {
  const [account, setAccount] = useState<GoogleAccount | null>(currentGoogleAccount);
  useEffect(() => subscribeGoogleAccount(setAccount), []);
  const refresh = useCallback(() => setAccount(currentGoogleAccount()), []);
  return [account, refresh] as const;
}
