import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import { createRng } from '@zero1/core';
import { usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { gridPlaces, usePlaces } from '../kit/match/places.ts';
import { countOf, reachOf } from './house.ts';
import { cornerOf, planHouse, type Plan } from './layout.ts';
import './lights.css';
import type { LightsConfig, LightsRound } from './logic.ts';
import { DOOR, ROOMS, SIGNS, WALLPAPERS, type Room } from './rooms.ts';
import { drawScenery } from './scenery.ts';
import { PartyThings, Sky } from './Sky.tsx';
import { S } from './strings.ts';
import { useHouse } from './useHouse.ts';
import { Window } from './Window.tsx';

export function Stage({ config, round, roundIndex, env, api }: StageProps<LightsConfig, LightsRound>) {
  const { t, lang } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const { size, goal, seed } = round;
  const plan = useMemo(() => (width > 0 ? planHouse({ width, height }, size) : null), [width, height, size]);
  const house = useHouse({ round, roundIndex, env, api });

  // Where sleep and party take turns, the friends say what they want now.
  const isMixed = config.levels[env.difficulty].goal === 'both';
  const wish = goal === 'sleep' ? S.sleep : S.party;
  const isTold = useRef(false);
  const tell = useEffectEvent(() => {
    if (isTold.current || env.reveal) return;
    isTold.current = true;
    void api.say(t(wish));
  });
  useEffect(() => {
    if (isMixed && roundIndex > 0) tell();
  }, [isMixed, roundIndex]);
  const askSign = usePress<HTMLButtonElement>(() => {
    if (!env.paused) void api.say(t(wish));
  });

  return (
    <div
      ref={stage}
      className="lo-stage"
      dir="ltr"
      data-goal={goal}
      data-done={house.isDone || undefined}
      data-calm={env.reducedMotion || undefined}
      style={{ '--speed': env.speed } as CSSProperties}
    >
      {plan && (
        <>
          <Scenery plan={plan} wall={round.wall} />
          <Sky plan={plan} seed={seed} dark={size * size - countOf(house.lit)} windows={size * size} isAsleep={house.isDone && goal === 'sleep'} isCalm={env.reducedMotion} onMoon={() => api.note(88, { instrument: 'celesta', volume: 0.5 })} />
          {goal === 'party' && <PartyThings plan={plan} isOn={house.isDone} />}
          <button type="button" className="lo-sign" aria-label={t(wish)} lang={lang} style={{ left: plan.sign.x - plan.sign.r, top: plan.sign.y - plan.sign.r, width: plan.sign.r * 2, height: plan.sign.r * 2 }} {...askSign}>
            <Drawing svg={SIGNS[goal]} />
          </button>
          <Windows round={round} plan={plan} house={house} />
          {/* The youngest find their way back without it. */}
          {env.difficulty > 1 && (
            <RoundButton
              color="white" icon="restart" label={t(S.again)} sound={null} className="lo-again"
              disabled={!house.canRestart} onClick={house.restart} style={{ '--cap': `${plan.tool * 0.9}px`, '--lip': `${plan.tool * 0.1}px` } as CSSProperties}
            />
          )}
        </>
      )}
    </div>
  );
}

function Scenery({ plan, wall }: { plan: Plan; wall: number }) {
  const svg = useMemo(() => drawScenery(plan, wall), [plan, wall]);
  const { door } = plan;
  const high = door && Math.min(door.h * 0.8, door.w * 0.9, 150);
  return (
    <>
      <svg className="lo-scenery" width={plan.width} height={plan.height} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
      {door && high && <Drawing className="lo-door" svg={DOOR} style={{ height: high, left: door.x + door.w * (door.isBeside ? 0.44 : 0.5) - (high * 120) / 210 / 2, top: plan.ground - high + 5 }} />}
    </>
  );
}

/** Who lives where. Nobody has the same neighbour twice as long as there are enough of them. */
function useRooms(seed: number, count: number): { room: Room; wallpaper: number }[] {
  return useMemo(() => {
    const rng = createRng(seed);
    const rooms: Room[] = [];
    while (rooms.length < count) rooms.push(...rng.shuffle(ROOMS));
    return rooms.slice(0, count).map((room, i) => ({ room, wallpaper: (i + rng.int(0, 1)) % WALLPAPERS }));
  }, [seed, count]);
}

function Windows({ round, plan, house }: { round: LightsRound; plan: Plan; house: ReturnType<typeof useHouse> }) {
  const { t } = useLocale();
  const { size, reach, goal, seed } = round;
  const places = useMemo(() => gridPlaces(size, size), [size]);
  const { of, at } = usePlaces(places);
  const rooms = useRooms(seed, places.length);
  /** The window under the mouse or the finger, or the one that the keys have reached. */
  const [aim, setAim] = useState<number | null>(null);
  const aimed = aim === null || house.isLocked ? 0 : reachOf({ size, reach }, aim);
  const corner = cornerOf(plan, size);
  const { last } = house;
  const changed = last ? reachOf({ size, reach }, last.cell) : 0;
  const lateOf = (cell: number) => (last ? Math.abs(Math.floor(cell / size) - Math.floor(last.cell / size)) + Math.abs((cell % size) - (last.cell % size)) : 0);
  const beats = useBeats(changed, last?.count ?? 0);
  const press = usePress<HTMLButtonElement>((button) => house.press(Number(button.dataset.place)));
  return (
    <div
      className="lo-windows"
      role="group"
      aria-label={t(S.house)}
      style={{ left: corner.x, top: corner.y, '--w': `${plan.cell.w}px`, '--h': `${plan.cell.h}px`, gridTemplateColumns: `repeat(${size}, var(--w))` } as CSSProperties}
      onPointerLeave={() => setAim(null)}
      onPointerUp={({ pointerType }) => pointerType !== 'mouse' && setAim(null)}
      onPointerCancel={() => setAim(null)}
      onBlur={() => setAim(null)}
    >
      {rooms.map(({ room, wallpaper }, cell) => {
        const bit = 1 << cell;
        const isLit = (house.lit & bit) !== 0;
        const { onFocus, ...place } = of(cell);
        return (
          <Window
            key={cell}
            {...place}
            {...press}
            onFocus={({ currentTarget }) => {
              onFocus();
              if (currentTarget.matches(':focus-visible')) setAim(cell);
            }}
            onPointerEnter={() => setAim(cell)}
            aria-label={t(isLit ? S.lit : S.dark, house.place(cell))}
            aria-disabled={house.isLocked || undefined}
            tabIndex={cell === at ? 0 : -1}
            room={room}
            wallpaper={wallpaper}
            isLit={isLit}
            goal={goal}
            isDone={house.isDone}
            isBegun={last !== null}
            hasMoon={(house.moons & bit) !== 0}
            invites={(house.inviting & bit) !== 0}
            isAimed={(aimed & bit) !== 0}
            late={lateOf(cell)}
            beat={beats[cell] ?? 0}
          />
        );
      })}
    </div>
  );
}

/** How often each window was changed. Every change starts its little hop afresh. */
function useBeats(changed: number, count: number): readonly number[] {
  const [state, setState] = useState<{ count: number; beats: readonly number[] }>({ count: 0, beats: [] });
  if (state.count === count) return state.beats;
  const beats = Array.from({ length: 25 }, (_, cell) => (count === 0 ? 0 : (state.beats[cell] ?? 0) + ((changed >> cell) & 1)));
  setState({ count, beats });
  return beats;
}
