import { useState } from 'react';

import { useTranslation } from '../../i18n/LocaleProvider';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import { Section } from '../../ui/Section';
import { Spinner } from '../../ui/Spinner';
import { useOpenScreen } from '../session';

import { GroupDetailDialog } from './GroupDetailDialog';
import { useOwnerGroups } from './useOwnerGroups';

/**
 * "Skupiny" on the app owner's page (spec 2): every group, open ones first, with its state and how
 * many organizers it has; a tap opens its detail. "Nová skupina" founds another in the wizard
 * (spec 4); a group whose founding was cut off says so and leads to finishing or deleting it.
 */
export function OwnerGroups() {
  const { t } = useTranslation();
  const { groups, failed } = useOwnerGroups();
  const openScreen = useOpenScreen();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The detail follows the live group, so opening or archiving it shows at once.
  const selected = groups?.find((group) => group.turnus.id === selectedId) ?? null;

  return (
    <Section
      title={t('owner.groups')}
      actions={[{ label: t('owner.newGroup'), onClick: () => openScreen('/owner/new') }]}
    >
      {groups === null ? (
        failed ? (
          <p className="text-sm text-danger">{t('owner.failed')}</p>
        ) : (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        )
      ) : groups.length === 0 ? (
        <p className="rounded-card border border-dashed border-border px-4 py-3 text-sm text-content-muted">
          {t('entry.empty')}
        </p>
      ) : (
        <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
          {groups.map(({ turnus, organizerCount }) => (
            <button
              key={turnus.id}
              type="button"
              onClick={() =>
                turnus.setup !== null
                  ? openScreen(`/owner/finish/${turnus.id}`)
                  : setSelectedId(turnus.id)
              }
              className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left"
            >
              <Icon name="groups" className="h-5 w-5 shrink-0 text-content-muted" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-content">{turnus.name}</span>
                <span className="block text-xs text-content-muted">
                  {organizerCount === null
                    ? turnus.slug
                    : `${turnus.slug} · ${t('owner.organizerCount', { count: organizerCount })}`}
                </span>
              </span>
              {turnus.setup !== null ? (
                <Chip tone="warning">{t('founding.unfinishedChip')}</Chip>
              ) : (
                <Chip tone={turnus.archived ? 'muted' : 'success'}>
                  {t(turnus.archived ? 'owner.archived' : 'owner.open')}
                </Chip>
              )}
              <Icon name="chevron" className="h-4 w-4 shrink-0 text-content-muted" />
            </button>
          ))}
        </div>
      )}

      {selected !== null && (
        <GroupDetailDialog
          group={selected.turnus}
          organizerCount={selected.organizerCount}
          onClose={() => setSelectedId(null)}
        />
      )}
    </Section>
  );
}
