import { useMemo, useRef, type CSSProperties } from 'react';
import { DragArea, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useFirstFocus, WATCH_KEYS } from '../counting/counting.ts';
import { planTable, type Box } from './layout.ts';
import type { ShareConfig, ShareRound } from './logic.ts';
import { envied, isRestLeft, type Place } from './sharing.ts';
import { S } from './strings.ts';
import { placeAt, Sign, Table } from './Table.tsx';
import { useDealing } from './useDealing.ts';

/** With fewer things than this it is more fun to deal them out one by one. */
const MANY = 10;

/** Things are dealt out by hand, until it is fair. */
export function Dealing({ config, round, env, api }: Pick<StageProps<ShareConfig, ShareRound>, 'config' | 'round' | 'env' | 'api'>) {
  const { t, n } = useLocale();
  const { friends, shares, count, rest, hasJar } = round;
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const hasButton = count >= MANY;
  const plan = useMemo(
    () => (width > 0 ? planTable({ width, height, scale: env.scale, friends: friends.length, onPlate: Math.max(4, ...shares.map((share) => share + 1)), things: count, hasJar, hasButton, choices: 0, hasSum: false }) : null),
    [width, height, env.scale, friends, shares, count, hasJar, hasButton],
  );
  const game = useDealing({ round, env, api }, stage);
  const { laid, isActive, isOver } = game;
  useFirstFocus(stage, plan !== null, '.share-give');
  if (!plan) return <div ref={stage} className="share-stage" />;

  const hint = isActive ? env.hint : 0;
  const have = (place: Place) => (place === 'jar' ? laid.jar.length : place === 'platter' ? laid.platter.length : laid.plates[place].length);
  const isForJar = isRestLeft(laid, round);
  const calls = (place: Place) => {
    if (!isActive) return undefined;
    if (place === 'jar') return isForJar ? 'loudly' : undefined;
    if (place === 'platter' || laid.platter.length === 0) return undefined;
    if (hint > 0) return have(place) < shares[place] ? 'loudly' : undefined;
    return game.touched === null && env.difficulty === 1 ? 'softly' : undefined;
  };
  const signOf = (place: Place) => {
    if (place === 'platter') return have(place) > 0 && <Sign>{n(have(place))}</Sign>;
    if (place === 'jar') return have(place) > 0 && <Sign kind={isOver ? 'right' : undefined}>{n(have(place))}</Sign>;
    if (hint > 1) return <Sign kind={have(place) === shares[place] ? 'right' : 'wanted'}>{n(shares[place])}</Sign>;
    return (config.counts || isOver) && have(place) > 0 && <Sign kind={isOver ? 'right' : undefined}>{n(have(place))}</Sign>;
  };
  const isTooMuch = (place: Place) => hint > 0 && have(place) > (place === 'jar' ? rest : place === 'platter' ? count : shares[place]);
  return (
    <div ref={stage} className="share-stage" style={{ '--z1-speed': env.speed } as CSSProperties} {...WATCH_KEYS}>
      <DragArea
        env={{ ...env, paused: !isActive }}
        // The things ring by themselves, and the plates say what lies on them.
        api={{ sfx: (name) => name !== 'drop' && api.sfx(name), announce: game.announce }}
        onDrop={game.drop}
        // Whoever pulls a thing off a plate does not want it there.
        onMiss={(pieceId) => game.drop({ pieceId, targetId: 'platter' })}
        placeFor={game.placeFor}
      >
        <Table
          {...{ round, env, plan, laid, isActive, signOf, calls }}
          mood={isOver ? 'happy' : 'calm'}
          envied={isOver ? null : envied(laid, round)}
          slotsOf={hint > 1 ? (plate) => shares[plate] : undefined}
          callsBack={isTooMuch}
          hasBack={(place) => place === game.touched || laid.platter.length === 0 || isTooMuch(place)}
          give={game.give}
          takeBack={game.takeBack}
          sayWish={game.sayWish}
          shakes={game.shakes}
          isInviting={isActive && game.touched === null && env.difficulty === 1}
        />
        {plan.button && <OneEach box={plan.button} label={t(S.oneEach)} isActive={isActive && laid.platter.length > 0} onPress={game.dealOne} />}
      </DragArea>
    </div>
  );
}

/** One for each, at one stroke. */
const OneEach = ({ box, label, isActive, onPress }: { box: Box; label: string; isActive: boolean; onPress(): void }) => (
  <span className="share-one-place" style={placeAt(box)}>
    <button type="button" className="share-one z1-paint" data-paint="yellow" aria-label={label} aria-disabled={!isActive || undefined} style={{ '--size': `${Math.min(box.width, box.height * 0.92, 130)}px` } as CSSProperties} {...usePress(onPress)}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <g stroke="#1E2A5A" strokeWidth="6" strokeLinecap="round" fill="none"><path d="M50 40V56M37 37Q23 42 21 54M63 37Q77 42 79 54" /><path d="M43.500 51 50 58 56.500 51M14 48 20.500 56 28 50M72 50 79.500 56 86 48" strokeLinejoin="round" /></g>
        <circle cx="50" cy="25" r="13" fill="#D93E56" /><circle cx="49" cy="24" r="11.500" fill="#FF6B6B" /><circle cx="45" cy="20" r="3.500" fill="#FFF" opacity=".85" />
        {[21, 50, 79].map((x) => <g key={x}><rect x={x - 13} y="67" width="26" height="13" rx="6.500" fill="#0E8F86" /><rect x={x - 13} y="65" width="26" height="11" rx="5.500" fill="#FFF" /></g>)}
      </svg>
    </button>
  </span>
);
