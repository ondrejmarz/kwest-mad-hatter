import { useLocation, useNavigate } from 'react-router-dom';

import { useTranslation } from '../../i18n/LocaleProvider';
import { BackHeading } from '../../ui/BackHeading';
import { Spinner } from '../../ui/Spinner';
import { useIsOwner, useSession } from '../session';

import { GoogleSignInCard } from './GoogleSignInCard';
import { OwnerLibrarySection } from './library/OwnerLibrarySection';
import { NotOwnerCard } from './NotOwnerCard';
import { OwnerGroups } from './OwnerGroups';
import { useGoogleAccount } from './useGoogleAccount';

/**
 * "Správa aplikace" (spec 2), a page of the entry screen reached by a long press on the app's name
 * (or, for the owner, from the app menu on the entry screen or the profile, which its back arrow
 * returns to). Anyone may land here: without Google it offers the sign-in; signed in but not the
 * owner, the uid to register in the console; the owner gets the groups and the library (spec 4).
 */
export function OwnerScreen() {
  const { t } = useTranslation();
  const { uid } = useSession();
  const isOwner = useIsOwner();
  const [google, refreshGoogle] = useGoogleAccount();
  const location = useLocation();
  const navigate = useNavigate();
  // Kept in the history entry: the shell may hold on a spinner while the new account settles in,
  // which unmounts this page, and the notice must survive that.
  const state = (location.state as { from?: unknown; switched?: unknown } | null) ?? {};
  const switched = state.switched === true;
  const backTo = typeof state.from === 'string' ? state.from : '/enter';

  return (
    <section className="flex flex-col gap-6">
      <header>
        <BackHeading title={t('owner.title')} backTo={backTo} />
        <p className="mt-2 text-content-muted">{t('owner.intro')}</p>
      </header>

      {switched && (
        <div className="rounded-card border border-warning/40 bg-surface-raised p-4">
          <p className="text-sm text-content">{t('owner.switched')}</p>
        </div>
      )}

      {uid === null || isOwner === null ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : isOwner ? (
        <>
          {google !== null && google.email !== null && (
            <p className="-mt-3 text-sm text-content-muted">
              {t('owner.account', { email: google.email })}
            </p>
          )}
          <OwnerGroups />
          <OwnerLibrarySection />
        </>
      ) : google === null ? (
        <GoogleSignInCard
          onLinked={refreshGoogle}
          onSwitched={() => {
            refreshGoogle();
            void navigate(location.pathname, {
              replace: true,
              state: { ...state, switched: true },
            });
          }}
        />
      ) : (
        <NotOwnerCard uid={uid} email={google.email} />
      )}
    </section>
  );
}
