import { type ReactNode } from 'react';

import { BackHeading } from './BackHeading';
import { Spinner } from './Spinner';

/**
 * A screen of its own opened from a card's actions or a menu (a player's coins, a new task, the group
 * settings): the title after an arrow back, then the content in one column that stays narrow on a
 * wide screen, like a dialog would. While what it shows is still loading, a spinner stands in.
 */
export function SubScreen({
  title,
  backTo,
  action,
  loading = false,
  children,
}: {
  title: string;
  /** Where the arrow leads when the screen was not opened in the app (a reload, a link). */
  backTo: string;
  action?: ReactNode;
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <BackHeading title={title} backTo={backTo} {...(action !== undefined ? { action } : {})} />
      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        children
      )}
    </section>
  );
}
