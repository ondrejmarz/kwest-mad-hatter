import { type ReactNode, useEffect, useState } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';

import { acceptTerms, watchAcceptance } from '../../data/terms';
import { ClaimPlayerScreen, CreatePlayerScreen } from '../../features/players';
import { useSession, useTurnus, usePlayers, useMyPlayer } from '../../features/session';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { FormError } from '../../ui/FormError';
import { Spinner } from '../../ui/Spinner';

// Only identity selection can precede consent. A new device must resolve the
// character before we know whether this version has already been accepted.
export function TermsGate({ children }: { children: ReactNode }) {
  const { role, turnus, switchTurnus } = useSession();
  const group = useTurnus();
  const players = usePlayers();
  const player = useMyPlayer();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const claim = useMatch('/players/:playerId/claim');
  const create = useMatch('/players/new');
  if (role === 'admin') return children;
  if (group.status === 'loading') return <Spinner />;
  if (group.status === 'error' || !group.data || group.data.id !== turnus?.id)
    return <Button onClick={switchTurnus}>{t('terms.leave')}</Button>;
  const { id, name, terms, termsVersion } = group.data;
  if (!terms) return children;
  if (players.status === 'loading') return <Spinner />;
  if (!player || !termsVersion)
    return (
      <main className="h-dvh overflow-y-auto bg-surface px-4 py-10 text-content">
        {claim ? (
          <ClaimPlayerScreen />
        ) : create ? (
          <CreatePlayerScreen />
        ) : (
          <section className="mx-auto flex max-w-lg flex-col gap-3">
            <h1 className="text-xl font-bold">{t('playerActions.claim')}</h1>
            <Button variant="ghost" onClick={switchTurnus}>
              {t('terms.leave')}
            </Button>
            {players.status === 'ready' ? (
              <>
                <Button onClick={() => void navigate('/players/new')}>
                  {t('players.createTitle')}
                </Button>
                {players.data.map((p) =>
                  p.status === 'approved' ? (
                    <Button
                      variant="secondary"
                      key={p.id}
                      onClick={() => void navigate('/players/' + p.id + '/claim')}
                    >
                      {p.name}
                    </Button>
                  ) : (
                    <p key={p.id}>
                      {p.name} · {t('players.pending')}
                    </p>
                  ),
                )}
              </>
            ) : (
              <FormError message={t('common.somethingWrong')} />
            )}
          </section>
        )}
      </main>
    );
  return (
    <Agreement
      key={[id, player.id, termsVersion].join('/')}
      group={id}
      name={name}
      player={player.id}
      version={termsVersion}
      text={terms}
    >
      {children}
    </Agreement>
  );
}

function Agreement({
  children,
  group,
  name,
  player,
  version,
  text,
}: {
  children: ReactNode;
  group: string;
  name: string;
  player: string;
  version: number;
  text: string;
}) {
  const { t } = useTranslation();
  const { switchTurnus } = useSession();
  const [accepted, setAccepted] = useState<boolean | null>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => watchAcceptance(group, player, version, setAccepted), [group, player, version]);
  if (accepted) return children;
  if (accepted === undefined) return <Spinner />;
  async function submit() {
    setBusy(true);
    setFailed(false);
    try {
      if (await acceptTerms(group, player, version)) setAccepted(true);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex h-dvh items-center justify-center overflow-y-auto bg-surface p-3 text-content">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="agreement-title"
        className="flex max-h-full w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-card border border-border bg-surface-raised p-4"
      >
        <header>
          <h1 id="agreement-title" className="font-serif text-2xl font-bold">
            {t('terms.title')}
          </h1>
          <p className="break-words text-sm text-content-muted">
            {name} · v{version}
          </p>
        </header>
        <div
          tabIndex={0}
          className="min-h-24 overflow-y-auto whitespace-pre-wrap break-words border-y border-border py-4 font-serif text-base leading-relaxed"
        >
          {text}
        </div>
        <p className="text-sm">{t('terms.notice')}</p>
        <FormError message={failed || accepted === null ? t('terms.error') : null} />
        <Button disabled={busy} onClick={() => void submit()}>
          {t('terms.accept')}
        </Button>
        <Button variant="secondary" onClick={switchTurnus}>
          {t('terms.leave')}
        </Button>
      </section>
    </div>
  );
}
