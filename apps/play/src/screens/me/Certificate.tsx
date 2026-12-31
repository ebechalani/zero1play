import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { Drawing, roomSvg } from '@zero1/art';
import { stripTashkeel, type Profile } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { EffectsContext, EffectsLayer, useEffects } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { SpeechBubble, ToyButton } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { useMusic } from '../../app/sound.ts';
import { printPaper } from '../../parts/paper.ts';
import { usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { Paper } from './certificate/Paper.tsx';
import { pictureOf } from './certificate/picture.ts';
import { K } from './certificate/strings.ts';
import { K as PASSPORT } from './passport/strings.ts';
import { useVisas, type Visa } from './passport/useVisas.ts';
import { K as ROOM } from './room/strings.ts';
import { useCompanion } from './room/useCompanion.ts';
import { useGuide } from './useGuide.ts';
import '../../parts/paper.css';
import './room/me.css';
import './avatar/avatar.css';
import './certificate/certificate.css';

/** The certificate of a world, to look at, to print and to keep. Its address holds the id of the world. */
export function Screen() {
  const { certificateId } = useParams();
  const player = usePlayer();
  const visas = useVisas();
  if (!player) return null;
  const visa = visas.find(({ world }) => world.id === certificateId);
  // A world that is gone, or one without a certificate.
  if (!visa?.certificate) return <Navigate to={paths.progress} replace />;
  return <Certificate key={`${player.id} ${visa.world.id}`} player={player} visa={visa} />;
}

function Certificate({ player, visa: { world, certificate } }: { player: Profile; visa: Visa }) {
  const app = useApp();
  const { t, spoken } = useLocale();
  const go = useGo();
  const back = useGoBack(paths.progress);
  const saving = useSaving();
  const { reducedMotion } = usePlayerSettings();
  const { effects, layer } = useEffects(!reducedMotion);
  const companion = useCompanion(player);
  const { talking, say } = useGuide();
  const [busy, setBusy] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  const wall = useMemo(() => roomSvg(player.room.wallpaper), [player.room.wallpaper]);
  const { earnedAt, way } = certificate!;
  useMusic('home');

  const waiting = `${spoken(K.waiting, { world: spoken(world.name) })} ${spoken(way === 'challenge' ? PASSPORT.byChallenge : PASSPORT.byGames)}`;
  const praise = (name: string) =>
    [`${spoken(K.title)}.`, `${name ? `${spoken(K.to)} ${name}` : spoken(K.mine)},`, spoken(way === 'challenge' ? K.challenge : K.games), `${spoken(world.name)}.`, spoken(K.bravo)].join(' ');
  const read = () => void (earnedAt ? say(praise(player.name), praise('')) : say(waiting));
  useEffect(() => {
    if (earnedAt) {
      app.audio.sfx('win');
      effects.celebrate();
    }
    read();
    // Once, when it opens.
  }, []);

  const keep = async () => {
    setBusy(true);
    // No signs that a file name cannot hold, and no vowel marks, which some systems spoil.
    const name = stripTashkeel([t(K.title), player.name, t(world.name)].filter(Boolean).join(' - ')).replace(/[\\/:*?"<>|]+/g, ' ');
    // A picture that cannot be made is a file that cannot be saved: the same words tell about both.
    await saving.file({ name: `${name}.png`, mime: 'image/png', bytes: () => pictureOf(paper.current!) });
    setBusy(false);
  };

  const friend = (
    <button type="button" className="certificate-friend" aria-label={t(PASSPORT.certificate)} onClick={read}>
      <CharacterView id={companion.id} expression={earnedAt ? 'celebrating' : talking ? 'explaining' : 'idle'} talking={talking} />
    </button>
  );
  return (
    <EffectsContext value={effects}>
      <main className="me dressing">
        <div className="dressing-page certificate-room">
          <Drawing svg={wall} className="dressing-wall" />
          <ScreenHead onBack={(origin) => void back(origin)} title={t(PASSPORT.certificate)}>
            <span />
          </ScreenHead>
          {earnedAt ? (
            <>
              {friend}
              <div className="certificate-place">
                <Paper ref={paper} world={world} name={player.name} way={way} earnedAt={earnedAt} />
              </div>
              <div className="certificate-actions no-paper">
                {app.platform.kind !== 'mobile' && (
                  <ToyButton color="yellow" icon="print" onClick={() => void printPaper(paper.current!)}>
                    {t(K.print)}
                  </ToyButton>
                )}
                <ToyButton color="turquoise" icon="image" loading={busy} onClick={() => void keep()}>
                  {t(K.keep)}
                </ToyButton>
              </div>
            </>
          ) : (
            <div className="certificate-waiting">
              {friend}
              <SpeechBubble tail="start" speaking={talking} onListen={read} live wordy>
                <p>{t(K.waiting, { world: t(world.name) })}</p>
                <p>{t(way === 'challenge' ? PASSPORT.byChallenge : PASSPORT.byGames)}</p>
                <ToyButton color="yellow" iconEnd="forward" onClick={(event) => void go(paths.world(world.id), { origin: event })}>
                  {t(ROOM.letsGo)}
                </ToyButton>
              </SpeechBubble>
            </div>
          )}
        </div>
      </main>
      <EffectsLayer ref={layer} />
    </EffectsContext>
  );
}
