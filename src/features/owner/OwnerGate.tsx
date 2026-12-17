import { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import { Spinner } from '../../ui/Spinner';
import { useIsOwner, useSession } from '../session';

/**
 * Lets only the app owner through to a page under "Správa aplikace" (spec 4); anyone else goes to
 * the owner's page itself, which says what to do. The rules guard every write anyway.
 */
export function OwnerGate({ children }: { children: ReactNode }) {
  const { uid } = useSession();
  const isOwner = useIsOwner();
  if (uid === null || isOwner === null) {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    );
  }
  if (!isOwner) return <Navigate to="/owner" replace />;
  return <>{children}</>;
}
