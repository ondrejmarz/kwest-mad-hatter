import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';

import { db } from '../../data/firebase';
import { findTurnusBySlug, getMyMembership, listTurnuses } from '../../data/repositories/turnus';
import type { Turnus } from '../../data/schemas/turnus';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { MenuRow } from '../../ui/MenuRow';
import { Section } from '../../ui/Section';
import { Spinner } from '../../ui/Spinner';
import { AppMenuRows } from '../app-menu';
import { InstallBanner } from '../install';
import { useSession } from '../session';

import type { EntryOutletContext } from './EntryLayout';
import { readInviteLink } from './inviteLink';
import { JoinTurnusDialog } from './JoinTurnusDialog';

/**
 * The entry screen (spec 3a), built like the board: every turnus to pick from (picking one opens
 * the join dialog, or goes straight in on a device that joined it before), then the app menu with
 * the language, the rules, installing, "Správa aplikace" for the app owner and "O aplikaci" (a page
 * of its own, like the rules). A device an organizer's code reset signed out lands here with a
 * card that says so and asks for the new code. An organizer invite link opens its group's join
 * dialog with the code filled in, hidden groups included (spec 2).
 */
export function EntryHomeScreen() {
  const { t } = useTranslation();
  const { uid, turnus: remembered, codeChanged } = useSession();
  const { beginEnter } = useOutletContext<EntryOutletContext>();
  const [turnuses, setTurnuses] = useState<readonly Turnus[] | null>(null);
  const [selected, setSelected] = useState<{ turnus: Turnus; codeChanged: boolean } | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  // The group a code reset signed this device out of, once the list has it.
  const signedOutOf =
    remembered !== null ? turnuses?.find((x) => x.id === remembered.id) : undefined;
  const navigate = useNavigate();
  const location = useLocation();
  const inviteLink = readInviteLink(location.search);
  const inviteSlug = inviteLink?.slug ?? null;
  // The group the invite link names, looked up by its slug (`null` when there is none).
  const [linked, setLinked] = useState<{ slug: string; turnus: Turnus | null } | null>(null);
  const linkedGroup = linked !== null && linked.slug === inviteSlug ? linked : null;
  const invitedTo = linkedGroup?.turnus ?? null;
  const dismissInvite = (): void => void navigate('/enter', { replace: true });

  useEffect(() => {
    if (inviteSlug === null) return undefined;
    let active = true;
    findTurnusBySlug(db, inviteSlug)
      .catch(() => null)
      .then((turnus) => {
        if (active) setLinked({ slug: inviteSlug, turnus });
      });
    return () => {
      active = false;
    };
  }, [inviteSlug]);

  useEffect(() => {
    let active = true;
    listTurnuses(db)
      .then((list) => {
        if (active) setTurnuses(list);
      })
      .catch(() => {
        if (active) setTurnuses([]);
      });
    return () => {
      active = false;
    };
  }, []);

  // A device that already belongs to this turnus (a code was accepted here before) skips the code
  // and goes straight in; a turnus it has never joined still needs the code (the rules require it).
  const pick = async (turnus: Turnus): Promise<void> => {
    if (uid === null || checking !== null) return;
    setChecking(turnus.id);
    try {
      const membership = await getMyMembership(db, turnus.id, uid);
      if (membership.status === 'member') beginEnter(turnus);
      else setSelected({ turnus, codeChanged: membership.status === 'stale' });
    } catch {
      setSelected({ turnus, codeChanged: false });
    } finally {
      setChecking(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start">
      <div className="flex flex-col gap-6">
        {/* The add-to-home-screen nudge comes first, where a player first opens the shared link.
            It renders nothing once installed. */}
        <InstallBanner />
        {codeChanged && signedOutOf !== undefined && (
          <div className="rounded-card border border-warning/40 bg-surface-raised p-4">
            <p className="font-semibold text-content">
              {t('entry.codeChangedTitle', { name: signedOutOf.name })}
            </p>
            <p className="mt-1 text-sm text-content-muted">{t('entry.codeChangedBody')}</p>
            <Button
              className="mt-3"
              onClick={() => setSelected({ turnus: signedOutOf, codeChanged: true })}
            >
              {t('entry.codeChangedAction')}
            </Button>
          </div>
        )}
        {linkedGroup !== null && linkedGroup.turnus === null && (
          <div className="rounded-card border border-warning/40 bg-surface-raised p-4">
            <p className="text-sm text-content">{t('entry.unknownTurnus')}</p>
            <Button className="mt-3" variant="secondary" onClick={dismissInvite}>
              {t('entry.back')}
            </Button>
          </div>
        )}
        <div>
          <h1 className="text-balance text-lg font-semibold text-content">
            {t('entry.pickTitle')}
          </h1>
          <p className="mt-1 text-sm text-content-muted">{t('entry.pickSubtitle')}</p>
        </div>
        <Section title={t('entry.groupsTitle')}>
          {turnuses === null ? (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          ) : turnuses.length === 0 ? (
            <p className="rounded-card border border-dashed border-border px-4 py-3 text-sm text-content-muted">
              {t('entry.empty')}
            </p>
          ) : (
            <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
              {turnuses.map((turnus) => (
                <MenuRow
                  key={turnus.id}
                  icon="groups"
                  label={turnus.name}
                  chevron
                  disabled={checking !== null}
                  onClick={() => void pick(turnus)}
                />
              ))}
            </div>
          )}
        </Section>
      </div>

      <Section title={t('entry.appSection')}>
        <div className="divide-y divide-border rounded-card border border-border bg-surface-raised">
          <AppMenuRows rulesPath="/enter/rules" />
          <MenuRow
            icon="about"
            label={t('about.title')}
            chevron
            onClick={() => void navigate('/enter/about', { state: { from: '/enter' } })}
          />
        </div>
      </Section>

      {inviteLink !== null && invitedTo !== null && (
        <JoinTurnusDialog
          turnus={invitedTo}
          invite={inviteLink.code}
          onClose={dismissInvite}
          onJoined={() => beginEnter(invitedTo)}
        />
      )}
      {selected !== null && (
        <JoinTurnusDialog
          turnus={selected.turnus}
          codeChanged={selected.codeChanged}
          onClose={() => setSelected(null)}
          onJoined={() => beginEnter(selected.turnus)}
        />
      )}
    </div>
  );
}
