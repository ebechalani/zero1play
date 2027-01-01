import { useEffect } from 'react';
import { Avatar, HomePlace, HOUSE_WINDOW, Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { useActiveProfile, useApp, useContent, useSettings } from '@zero1/runtime';
import { ToyButton } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSpeak } from '../../app/sound.ts';
import { placeOf } from '../worlds/place.ts';
import { K as WORLDS } from '../worlds/strings.ts';
import { useNear, type Spot } from './guide.ts';
import { PLACE_IDS, PLACES, type PlaceId } from './places.ts';
import { K } from './strings.ts';

export interface SpotProps {
  /** Zero or One is talking about it. */
  lit: boolean;
  /** Somebody is talking, so nothing else is spoken. */
  quiet: boolean;
  /** Somebody comes near, or goes away again (null). */
  onNear(spot: Spot | null): void;
  /** The screen is about to close. */
  onLeave(): void;
}

/** One of the five places to go: a picture that comes alive, with its name on a sign. */
export function Place({ id, lit, quiet, onNear, onLeave }: SpotProps & { id: PlaceId }) {
  const { drawing, name, to, sound } = PLACES[id];
  const { audio } = useApp();
  const { t } = useLocale();
  const go = useGo();
  const speak = useSpeak();
  const { isNear, leave, handlers } = useNear(name, quiet);
  const badge = useBadge(id);
  useEffect(() => {
    if (!isNear) return;
    onNear(id);
    return () => onNear(null);
  }, [isNear, id, onNear]);

  return (
    <button
      type="button"
      className={`home-at home-place home-${id}`}
      data-lit={lit || undefined}
      aria-label={badge === 'new' ? t(K.somethingNew, { name: t(name) }) : t(name)}
      onClick={(event) => {
        leave();
        onLeave();
        audio.sfx(sound);
        void speak(name);
        void go(to, { origin: event });
      }}
      {...handlers}
    >
      <HomePlace id={drawing} awake={isNear || lit}>
        {id === 'world' && <Resident />}
      </HomePlace>
      <span className="home-sign">
        {badge && <Icon name={badge === 'locked' ? 'lock' : 'star'} className={`home-sign-${badge}`} />}
        {t(name)}
      </span>
    </button>
  );
}

/** Below the big button: every game on one list. On phones the map leads there, which needs its room here. */
export function AllGames({ quiet, onLeave }: Pick<SpotProps, 'quiet' | 'onLeave'>) {
  const { t } = useLocale();
  const go = useGo();
  const speak = useSpeak();
  const { leave, handlers } = useNear(WORLDS.allGames, quiet);
  return (
    <ToyButton
      icon="grid"
      color="white"
      className="home-at home-all"
      onClick={(event) => {
        leave();
        onLeave();
        void speak(WORLDS.allGames);
        void go(placeOf({ from: paths.home }), { origin: event });
      }}
      {...handlers}
    >
      {t(WORLDS.allGames)}
    </ToyButton>
  );
}

/** The places cannot be seen during the first questions, but their pictures are drawn then. So all of them are there when their turn comes. */
export const ComingPlaces = () => (
  <div className="home-coming" aria-hidden>
    {PLACE_IDS.map((id) => (
      <span key={id} className={`home-at home-${id}`}>
        <HomePlace id={PLACES[id].drawing} />
      </span>
    ))}
  </div>
);

/** The child looks out of the window of its own house. */
function Resident() {
  const profile = useActiveProfile();
  if (!profile) return null;
  const { x, y, w } = HOUSE_WINDOW;
  return (
    <span className="home-window" style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%` }}>
      <Avatar {...profile.avatar} />
    </span>
  );
}

/** A small mark on the sign: a lock where a code is asked, a star where something is new. */
function useBadge(id: PlaceId): 'locked' | 'new' | null {
  const hasPin = useSettings((settings) => settings.pin !== null);
  const hasRewards = useActiveProfile()?.rewards.some((reward) => !reward.seen) ?? false;
  const hasPacks = useNewPacks();
  if (id === 'create' || id === 'activities') return hasPin ? 'locked' : null;
  return (id === 'world' && hasRewards) || (id === 'packs' && hasPacks) ? 'new' : null;
}

/** Whether the library has something that this device can load. */
export function useNewPacks(): boolean {
  const { offer } = useContent();
  return offer !== null && (offer.available.length > 0 || offer.updates.some((pack) => pack.compatible));
}
