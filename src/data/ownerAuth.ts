import type { FirebaseError } from 'firebase/app';
import {
  GoogleAuthProvider,
  linkWithPopup,
  onIdTokenChanged,
  signInWithCredential,
  type User,
} from 'firebase/auth';

import { err, ok, type Result } from '../lib/result';
import { isOnline } from '../platform/connectivity/isOnline';

import { auth } from './firebase';

/**
 * The app owner's sign-in (spec 2). Every device starts anonymous; the owner links a Google account
 * to that anonymous account (`linkWithPopup`), so the uid, and with it every membership and
 * character of this device, stays. On a second device the Google account already belongs to the
 * first device's uid: this device then signs in as that account instead, and the memberships of its
 * own anonymous uid stay behind (it rejoins its groups by code). The role itself is an
 * `owners/{uid}` doc made by hand in the console.
 */

export interface GoogleAccount {
  readonly email: string | null;
}

function googleAccountOf(user: User | null): GoogleAccount | null {
  const google = user?.providerData.find((info) => info.providerId === 'google.com');
  return google === undefined ? null : { email: google.email };
}

/** The Google account linked to this device's user, if any. */
export const currentGoogleAccount = (): GoogleAccount | null => googleAccountOf(auth.currentUser);

/** Follows the signed-in user's Google link whenever the account or its tokens change. */
export const subscribeGoogleAccount = (
  onChange: (account: GoogleAccount | null) => void,
): (() => void) => onIdTokenChanged(auth, (user) => onChange(googleAccountOf(user)));

/** `linked`: this device's uid now carries the Google account. `switched`: the device took over the uid the account already had. */
export type GoogleSignIn = 'linked' | 'switched';
export type GoogleSignInFailure = 'cancelled' | 'blocked' | 'offline' | 'failed';

const CANCELLED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

const codeOf = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : '';

export async function signInWithGoogle(): Promise<Result<GoogleSignIn, GoogleSignInFailure>> {
  if (!isOnline()) return err('offline');
  const user = auth.currentUser;
  if (user === null) return err('failed');
  try {
    await linkWithPopup(user, new GoogleAuthProvider());
    return ok('linked');
  } catch (error) {
    const code = codeOf(error);
    if (code === 'auth/provider-already-linked') return ok('linked');
    if (code === 'auth/credential-already-in-use') {
      const credential = GoogleAuthProvider.credentialFromError(error as FirebaseError);
      if (credential === null) return err('failed');
      try {
        await signInWithCredential(auth, credential);
        return ok('switched');
      } catch {
        return err('failed');
      }
    }
    if (CANCELLED.has(code)) return err('cancelled');
    if (code === 'auth/popup-blocked') return err('blocked');
    if (code === 'auth/network-request-failed') return err('offline');
    return err('failed');
  }
}
