import { useEffect, useRef, useState, type RefObject } from 'react';
import { Logo } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { prefersReducedMotion, useApp, useProfiles, useSettings } from '@zero1/runtime';
import { SpeechBubble } from '@zero1/ui';
import { usePanel } from '../../app/navigation.ts';
import { useMusic } from '../../app/sound.ts';
import { COMPANIONS } from '../../parts/CompanionPicker.tsx';
import { playersOf, usePlayer } from '../../parts/players.ts';
import { K as PLAYERS } from '../players/strings.ts';
import { useCarryOn } from './carry-on.ts';
import { GrownUps, Player, Settings } from './Corners.tsx';
import { CarryOnCard, Friends, Greeting, INVITATIONS } from './Friends.tsx';
import { tour, useGaze, useLife, useTalk, type Line, type Spot } from './guide.ts';
import { Foreground, Land, useDepth } from './Land.tsx';
import { Ring, useIsStart, useOpening } from './Opening.tsx';
import { AllGames, ComingPlaces, Place } from './Place.tsx';
import { PLACE_IDS, type PlaceId } from './places.ts';
import { K } from './strings.ts';
import { Welcome } from './Welcome.tsx';
import './home.css';

/** The first thing anybody sees: the world of Zero and One, and five ways into it. */
export function Screen() {
  const app = useApp();
  const { t } = useLocale();
  const player = usePlayer();
  const welcomed = useSettings((settings) => settings.welcomed);
  const isCalm = useSettings(prefersReducedMotion);
  const { panel } = usePanel();
  const isHidden = useHidden();
  const isResting = panel !== null || isHidden;
  const isStart = useIsStart();
  const { opening, onDrawn, arrive } = useOpening(welcomed, isHidden);
  const isWaiting = opening === 'wait';
  const root = useRef<HTMLElement>(null);
  const logo = useRef<HTMLHeadingElement>(null);
  useMusic('home');
  useDepth(root, !isCalm && !isResting);

  return (
    <main ref={root} className="home" data-waiting={isWaiting || undefined} data-opening={(!isWaiting && opening) || undefined} data-resting={isResting || undefined}>
      <div className="home-scene" inert={isWaiting}>
        <Land onDrawn={onDrawn} />
        <div className="home-at home-logo">
          <h1 ref={logo}>
            <Logo sticker />
          </h1>
          <p className="home-credit">{t(K.createdBy)}</p>
        </div>
        {!welcomed ? (
          <>
            <ComingPlaces />
            <Welcome
              player={player}
              onDone={() => {
                app.settings.update({ welcomed: true });
                arrive();
              }}
            />
          </>
        ) : (
          player && <Inside player={player} root={root} isStart={isStart} isStill={isResting || isCalm} />
        )}
        <Settings language={welcomed} />
        <Foreground />
      </div>
      {opening && opening !== 'arrive' && <Ring logo={logo} opening={opening} />}
    </main>
  );
}

interface InsideProps {
  player: Profile;
  root: RefObject<HTMLElement | null>;
  /** The app has just been opened. */
  isStart: boolean;
  isStill: boolean;
}

/** Everything that leads somewhere, for the child who is playing. */
function Inside({ player, root, isStart, isStill }: InsideProps) {
  const app = useApp();
  const { t, dir } = useLocale();
  const { line, say, hush } = useTalk();
  const offer = useCarryOn();
  const [near, setNear] = useState<Spot | null>(null);
  const gaze = useGaze(root, line?.about ?? near);
  const side = dir === 'rtl' ? -1 : 1;
  const moods = useLife(!isStill && !line && !near, side);
  // While Zero asks who is playing, nothing on the screen pretends to know it.
  const [faces, forget] = useFaces(isStart);

  const greet = (name: string): Line => (name ? { who: 'zero', text: PLAYERS.hello, to: { name, toStrangers: K.hi } } : { who: 'zero', text: K.hi });
  const greeting: Line = faces ? { who: 'zero', text: PLAYERS.title } : greet(player.name);
  const choose = (profile: Profile) => {
    app.audio.sfx('unlock');
    forget();
    app.profiles.select(profile.id).then(
      () => say([greet(profile.name)]),
      (error: unknown) => console.error('The player could not be changed.', error),
    );
  };
  const listen = () => {
    const lines = faces ? [greeting] : tour(greeting);
    if (offer && !faces) lines.push({ who: 'one', text: INVITATIONS[offer.why], about: 'carry' });
    void say(lines);
  };

  const spot = (id: Spot) => ({ lit: line?.about === id, quiet: line !== null, onNear: setNear, onLeave: hush });
  const place = (id: PlaceId) => <Place key={id} id={id} {...spot(id)} />;
  const [play, ...others] = PLACE_IDS;
  return (
    <>
      <nav aria-label={t(K.places)}>
        {place(play)}
        <AllGames quiet={line !== null} onLeave={hush} />
        {line?.who === 'one' && !line.about ? (
          <SpeechBubble tail="bottom" live className="home-at home-one-says">
            {t(line.text)}
          </SpeechBubble>
        ) : (
          offer && !faces && <CarryOnCard offer={offer} {...spot('carry')} />
        )}
        {others.map(place)}
      </nav>
      <Friends moods={moods} gaze={gaze} line={line} side={side} onTouch={(who) => void say([{ who, text: who === 'zero' ? COMPANIONS.zeroSays : COMPANIONS.oneSays }])} />
      <Greeting greeting={greeting} line={line} faces={line ? null : faces} onChoose={choose} onListen={listen} onHush={hush} />
      {!faces && <Player player={player} />}
      <GrownUps />
    </>
  );
}

/** Everybody who plays on this device, the last one first. Zero asks once, when the app starts. */
function useFaces(isStart: boolean): [Profile[] | null, () => void] {
  const [isAsking, setAsking] = useState(isStart);
  const players = playersOf(useProfiles((state) => state));
  return [isAsking && players.length > 1 ? players : null, () => setAsking(false)];
}

function useHidden(): boolean {
  const [isHidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const look = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);
  return isHidden;
}
