import type { BallotDoc, PollDoc } from '../../data/schemas/poll';
import type { PlayerId } from '../../domain/ids';
import { tallyPoll } from '../../domain/poll';
import { useTranslation } from '../../i18n/LocaleProvider';
import { csCollator } from '../../lib/collator';
import { cx } from '../../lib/cx';

/**
 * A poll's results: each option with its count, its share of the voters as a bar, the
 * player's own choice marked, and in a public poll who chose it. Under them how many of the
 * characters voted. In a multiple choice poll the shares can add up to more than all.
 */
export function PollResults({
  poll,
  ballots,
  mine,
  names,
  total,
}: {
  poll: PollDoc;
  ballots: readonly BallotDoc[];
  /** The player's own choices, empty when they have not voted. */
  mine: readonly number[];
  names: ReadonlyMap<PlayerId, string>;
  /** How many characters could vote. */
  total: number;
}) {
  const { t, locale } = useTranslation();
  const tally = tallyPoll(poll, ballots);
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });

  return (
    <div className="mt-3 flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {poll.options.map((label, index) => {
          const count = tally.counts[index] ?? 0;
          const share = tally.voters === 0 ? 0 : count / tally.voters;
          const voters = (tally.voterIds[index] ?? [])
            .map((id) => names.get(id) ?? '?')
            .sort(csCollator.compare);
          const chosen = mine.includes(index);
          return (
            <li key={index}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span
                  className={cx(
                    'min-w-0 break-words',
                    chosen ? 'font-semibold text-accent' : 'text-content',
                  )}
                >
                  {chosen && <span aria-hidden="true">✓ </span>}
                  {label}
                </span>
                <span className="shrink-0 tabular-nums text-content-muted">
                  {count} · {percent.format(share)}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface">
                <div
                  className={cx(
                    'h-full rounded-full',
                    chosen ? 'bg-accent' : 'bg-content-muted/50',
                  )}
                  style={{ width: `${Math.round(share * 100)}%` }}
                />
              </div>
              {voters.length > 0 && (
                <p className="mt-1 text-xs text-content-muted">{voters.join(', ')}</p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-content-muted">
        {tally.voters === 0
          ? t('polls.noVotes')
          : t('polls.turnout', { count: tally.voters, total: Math.max(total, tally.voters) })}
      </p>
    </div>
  );
}
