import { useEffect, useRef, useState } from 'react';
import { Avatar, Icon, Mascot } from '@zero1/art';
import type { Expression, Profile } from '@zero1/core';
import { langOf, useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { RoundButton, SpeechBubble } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { COMPANIONS } from '../../parts/CompanionPicker.tsx';
import { CoverOf, wayTo } from '../../parts/Playable.tsx';
import { K as PLAYERS } from '../players/strings.ts';
import type { CarryOn } from './carry-on.ts';
import { useNear, type Friend, type Line, type Mood } from './guide.ts';
import type { SpotProps } from './Place.tsx';
import { K } from './strings.ts';

interface FriendsProps {
  moods: Record<Friend, Mood>;
  /** Where both look, when there is something to see. */
  gaze: Record<Friend, [number, number]> | null;
  line: Line | null;
  /** 1 when Zero stands on the left, -1 when he stands on the right. */
  side: number;
  onTouch(who: Friend): void;
}

/** Zero and One welcome the child, one on each side of the big button. */
export function Friends({ moods, gaze, line, side, onTouch }: FriendsProps) {
  const { t } = useLocale();
  const { audio } = useApp();
  const [touched, setTouched] = useState<{ who: Friend; expression: Expression } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const touch = (who: Friend) => {
    audio.sfx('bump');
    clearTimeout(timer.current);
    setTouched({ who, expression: 'surprised' });
    timer.current = window.setTimeout(() => {
      setTouched({ who, expression: 'celebrating' });
      timer.current = window.setTimeout(() => setTouched(null), 1900);
    }, 480);
    onTouch(who);
  };

  return (['zero', 'one'] as const).map((who) => {
    const talks = line?.who === who;
    const isTouched = touched?.who === who;
    const mood = line || gaze ? null : moods[who];
    return (
      <button key={who} type="button" className={`home-at home-friend home-${who}`} aria-label={t(COMPANIONS[who])} onClick={() => touch(who)}>
        <Mascot
          who={who}
          expression={isTouched ? touched.expression : talks ? 'explaining' : (mood?.expression ?? 'idle')}
          talking={talks}
          look={isTouched ? undefined : (gaze?.[who] ?? mood?.look)}
          // The hand that points is always the one towards the middle.
          flip={(who === 'one') === (side === 1)}
        />
      </button>
    );
  });
}

interface GreetingProps {
  /** What stands in the bubble while nobody talks. */
  greeting: Line;
  line: Line | null;
  /** Everybody who plays here, when Zero asks who it is this time. */
  faces: Profile[] | null;
  onChoose(profile: Profile): void;
  onListen(): void;
  onHush(): void;
}

/** Zero's bubble with the button for everybody who cannot read. */
export function Greeting({ greeting, line, faces, onChoose, onListen, onHush }: GreetingProps) {
  const { t } = useLocale();
  const shown = line?.who === 'zero' ? line : greeting;
  return (
    <div className="home-at home-say" data-open={line?.who === 'zero' || faces !== null || undefined}>
      <RoundButton icon={line ? 'sound-off' : 'sound'} label={t(line ? K.enough : K.listen)} color="yellow" sound={null} className="home-listen" onClick={line ? onHush : onListen} />
      <SpeechBubble tail="bottom" live className="home-bubble">
        {t(shown.text, shown.to && { name: shown.to.name })}
        {faces && <Faces faces={faces} onChoose={onChoose} />}
      </SpeechBubble>
    </div>
  );
}

/** The three who played last, and the way to everybody else and to a new player. */
function Faces({ faces, onChoose }: { faces: Profile[]; onChoose(profile: Profile): void }) {
  const { t } = useLocale();
  const go = useGo();
  return (
    <span className="home-faces">
      {faces.slice(0, 3).map((profile) => (
        <button key={profile.id} type="button" onClick={() => onChoose(profile)}>
          <Avatar {...profile.avatar} />
          <span dir="auto" lang={langOf(profile.name)}>{profile.name || t(PLAYERS.guest)}</span>
        </button>
      ))}
      <button type="button" onClick={(event) => void go(paths.players, { origin: event })}>
        <Icon name="profiles" />
        <span>{t(K.others)}</span>
      </button>
    </span>
  );
}

/** What One says about the card. */
export const INVITATIONS = { game: K.keepPlaying, made: K.newInClass, path: K.nextGame };

/** One offers to go on where the child stopped. */
export function CarryOnCard({ offer, lit, quiet, onNear, onLeave }: SpotProps & { offer: CarryOn }) {
  const { what, why, from } = offer;
  const { t } = useLocale();
  const { audio } = useApp();
  const go = useGo();
  const { isNear, leave, handlers } = useNear(what.title, quiet);
  useEffect(() => {
    if (!isNear) return;
    onNear('carry');
    return () => onNear(null);
  }, [isNear, onNear]);
  const title = t(what.title);
  const invitation = t(INVITATIONS[why]);
  return (
    <button
      type="button"
      className="home-at home-carry"
      data-lit={lit || undefined}
      aria-label={`${invitation}: ${title}`}
      onClick={(event) => {
        leave();
        onLeave();
        audio.sfx('open');
        void go(wayTo(what, from), { origin: event });
      }}
      {...handlers}
    >
      <span className="home-carry-picture">
        <CoverOf what={what} plain className="home-carry-cover" />
        <span className="home-carry-play">
          <Icon name="play" />
        </span>
      </span>
      <span className="home-carry-text">
        <span>{invitation}</span>
        <strong>{title}</strong>
      </span>
    </button>
  );
}
