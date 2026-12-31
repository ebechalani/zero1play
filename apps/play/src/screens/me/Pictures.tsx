import { useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { Drawing, Icon, roomSvg } from '@zero1/art';
import type { AlbumPicture, Profile } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { EffectsContext, EffectsLayer, PictureFrame, useEffects } from '@zero1/player';
import { usePictures } from '@zero1/runtime';
import { SpeechBubble, ToyButton } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { useNameOf, usePaintingGame } from './pictures/album.ts';
import { Look } from './pictures/Look.tsx';
import { K } from './pictures/strings.ts';
import { Wall } from './pictures/Wall.tsx';
import { useCompanion } from './room/useCompanion.ts';
import { useGuide } from './useGuide.ts';
import '../../parts/paper.css';
import './room/me.css';
import './avatar/avatar.css';
import './pictures/pictures.css';

/** Everything that a child has painted: on the wall, or one picture large. */
export function Screen() {
  const player = usePlayer();
  return player && <Pictures key={player.id} player={player} />;
}

function Pictures({ player }: { player: Profile }) {
  const { t, n } = useLocale();
  const pictures = usePictures((state) => state.pictures);
  const nameOf = useNameOf();
  const back = useGoBack(paths.me);
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { fromWall?: boolean } | null };
  const [params] = useSearchParams();
  const companion = useCompanion(player);
  const { reducedMotion } = usePlayerSettings();
  const { effects, layer } = useEffects(!reducedMotion);
  const wallpaper = useMemo(() => roomSvg(player.room.wallpaper), [player.room.wallpaper]);
  useMusic('home');

  const wanted = params.get('look');
  const found = pictures.findIndex(({ id }) => id === wanted);
  /** The place of the open picture. When it is thrown away, here or in another window, the next one comes in its place. */
  const place = useRef(-1);
  const at = found < 0 && wanted && place.current >= 0 ? Math.min(place.current, pictures.length - 1) : found;
  const picture = pictures[at] as AlbumPicture | undefined;
  /** The wall opens where somebody left it. */
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (picture) last.current = picture.id;
  }, [picture]);
  // The open picture is part of the address, so the back button of a tablet leads to the wall.
  const look = ({ id }: AlbumPicture, replace: boolean) => void navigate(paths.pictures(id), { replace, state: replace ? state : { fromWall: true } });
  const close = () => void (state?.fromWall ? navigate(-1) : navigate(paths.pictures(), { replace: true }));
  useEffect(() => {
    const wasOpen = place.current >= 0;
    place.current = picture ? at : -1;
    if (!wanted || found >= 0) return;
    if (picture) look(picture, true);
    else if (wasOpen) close();
  }, [wanted, picture]);

  return (
    <EffectsContext value={effects}>
      <main className="me dressing">
        <div className="dressing-page pictures-page" data-look={picture && true}>
          <Drawing svg={wallpaper} className="dressing-wall" />
          <ScreenHead onBack={(origin) => (picture ? close() : void back(origin))} title={t(picture ? nameOf(picture) : K.album)}>
            {pictures.length > 0 ? (
              <span className="pictures-count" aria-hidden>
                <Icon name="image" />
                {picture ? `${n(at + 1)}/${n(pictures.length)}` : n(pictures.length)}
              </span>
            ) : (
              <span />
            )}
          </ScreenHead>
          {picture ? (
            <Look
              player={player}
              picture={picture}
              name={nameOf(picture)}
              place={at + 1}
              count={pictures.length}
              before={pictures[at - 1]}
              after={pictures[at + 1]}
              friend={companion.id}
              onLook={(next) => look(next, true)}
            />
          ) : pictures.length > 0 ? (
            <Wall pictures={pictures} nameOf={nameOf} last={last.current} onOpen={(one) => look(one, false)} />
          ) : (
            <Empty friend={companion.id} />
          )}
        </div>
      </main>
      <EffectsLayer ref={layer} />
    </EffectsContext>
  );
}

/** Nothing was painted yet: a free frame, and the way to a game that fills it. */
function Empty({ friend }: { friend: string }) {
  const { t, spoken } = useLocale();
  const go = useGo();
  const game = usePaintingGame();
  const { talking, say } = useGuide();
  const tell = () => void say(spoken(K.room));
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tell();
    // Whoever has just thrown away the last picture with a key goes on from here.
    if (document.activeElement === document.body) page.current!.querySelector<HTMLElement>('.z1-toy:not(.z1-toy-round)')?.focus({ preventScroll: true });
    // Said once, when the album opens.
  }, []);
  return (
    <div ref={page} className="pictures-empty">
      <div className="pictures-free">
        <span className="pictures-string" aria-hidden />
        <PictureFrame width={4} height={3} tone={1} />
      </div>
      <div className="pictures-guide">
        <CharacterView id={friend} expression={talking ? 'explaining' : 'happy'} talking={talking} className="pictures-friend" />
        <SpeechBubble
          tail="start"
          speaking={talking}
          onListen={tell}
          wordy
          foot={
            game && (
              <ToyButton size="lg" color="leaf" icon="palette" onClick={(event) => void go(paths.play(game.id, paths.pictures()), { origin: event })}>
                {t(K.paint)}
              </ToyButton>
            )
          }
        >
          {t(K.room)}
        </SpeechBubble>
      </div>
    </div>
  );
}
