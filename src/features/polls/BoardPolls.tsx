import { useLayoutEffect, useRef, useState } from 'react';

import { sortPolls } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { cx } from '../../lib/cx';
import { Section, type SectionAction } from '../../ui/Section';
import { useSession } from '../session';

import { PollEditorDialog } from './PollEditorDialog';
import { PollHistoryDialog } from './PollHistoryDialog';
import { usePolls } from './PollsProvider';
import { PollSummary } from './PollSummary';

const GAP_PX = 8;

/**
 * The polls on the board. The running ones sit side by side in a row that swipes sideways (a native
 * scroll-snap row, which the tab swipe leaves alone): one at a time, the next peeking in. On a phone
 * the row runs out to the screen's edges, so a neighbour is cut by the screen, not by the page's
 * margin. Every poll is a summary of the same height with a "Detail" that opens it in full. The row
 * opens on the first poll the player has not voted in. The finished polls wait behind a link, and an
 * organizer starts a new one from the heading. With no polls at all, a player sees nothing and an
 * organizer just the way to start one.
 */
export function BoardPolls() {
  const { t } = useTranslation();
  const { role } = useSession();
  const { polls, myBallots, loaded, now } = usePolls();
  const { open, closed } = sortPolls(polls, now);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const isAdmin = role === 'admin';
  // Deleting the last finished poll leaves nothing to list.
  if (historyOpen && closed.length === 0) setHistoryOpen(false);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [started, setStarted] = useState(false);
  const [jumpTo, setJumpTo] = useState<number | null>(null);
  const count = open.length;

  // Once everything has loaded, start on the first poll still waiting for the player's vote. Only
  // once: a poll added later must not pull the row away from the one being read.
  if (!started && loaded && count > 0) {
    setStarted(true);
    const first = open.findIndex((poll) => !myBallots.has(poll.id));
    if (first > 0) setJumpTo(first);
  }
  useLayoutEffect(() => {
    if (jumpTo === null) return;
    const scroller = scrollerRef.current;
    const slide = slideRefs.current[jumpTo];
    if (scroller && slide) scroller.scrollLeft = jumpTo * (slide.offsetWidth + GAP_PX);
    setJumpTo(null);
  }, [jumpTo]);

  if (polls.length === 0 && !isAdmin) return null;
  const actions: SectionAction[] = [
    ...(closed.length > 0
      ? [
          {
            label: t('polls.history', { count: closed.length }),
            onClick: () => setHistoryOpen(true),
          },
        ]
      : []),
    ...(isAdmin ? [{ label: t('polls.newPoll'), onClick: () => setCreating(true) }] : []),
  ];

  return (
    <Section title={t('polls.title')} actions={actions}>
      {polls.length === 0 && (
        <p className="rounded-card border border-dashed border-border px-4 py-3 text-sm text-content-muted">
          {t('polls.none')}
        </p>
      )}

      {count > 0 && (
        <div
          ref={scrollerRef}
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 overflow-x-auto overflow-y-hidden px-4 md:mx-0 md:scroll-px-0 md:px-0"
          style={{ gap: GAP_PX }}
        >
          {open.map((poll, at) => (
            <div
              key={poll.id}
              ref={(node) => {
                slideRefs.current[at] = node;
              }}
              className={cx(
                'shrink-0 snap-start rounded-card border border-border bg-surface-raised p-4',
                // The next poll peeks in at the edge, so it is plain there is more to swipe to.
                count > 1 ? 'w-[calc(100%-1.5rem)]' : 'w-full',
              )}
            >
              <PollSummary poll={poll} />
            </div>
          ))}
        </div>
      )}

      {historyOpen && <PollHistoryDialog polls={closed} onClose={() => setHistoryOpen(false)} />}
      {creating && <PollEditorDialog poll={null} onClose={() => setCreating(false)} />}
    </Section>
  );
}
