import { useMemo, useRef, useState } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { clamp } from '../kit/pictures.ts';
import { Compass, levelOf, sightOf, useSight } from './Compass.tsx';
import { Arrows, Console, Grille, HoldButton, useConsole } from './Console.tsx';
import { divePilot, isOpen, newSubmarine, shift, stepSubmarine, turnRudder, type Submarine } from './dive.ts';
import type { Control } from './flight.ts';
import type { PilotConfig } from './logic.ts';
import { move, usePuffs } from './screen.ts';
import { seaScene, type DiveRound } from './sea.ts';
import { GateFront, MARGIN, Reef, SeaGround, Water, type SeaView } from './SeaScene.tsx';
import { Things } from './SeaThings.tsx';
import { S } from './strings.ts';
import { SpeedLamps, SUB_BOX, SubmarineDrawing, TankGauge } from './Submarine.tsx';
import { useFlight, type Advice } from './useFlight.ts';
import { useHands } from './useHeld.ts';

/** So much of the sea is always seen, from side to side and from top to bottom. */
const LEAST = { width: 80, height: 84 };
/** The reef in the haze passes at this share of the speed. */
const FAR = 0.45;
/** Seconds that the window looks ahead of the submarine. */
const AHEAD = 1.1;

export function DiveGame({ round, env, api }: StageProps<PilotConfig, DiveRound>) {
  const { t, n } = useLocale();
  const parts = useConsole(env.scale);
  const { root, room, plan } = parts;
  const [ship, body, near, front, far] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  /** Pixels of the bubble that shows what lies out of sight. */
  const bubble = plan.unit * 1.35;
  const compass = useRef<HTMLDivElement>(null);
  const { sight, see } = useSight();
  const [belly, tank] = [useRef<SVGRectElement>(null), useRef<SVGRectElement>(null)];
  const scene = useMemo(() => seaScene(round), [round]);
  const [taken, setTaken] = useState<readonly boolean[]>(() => scene.things.map(() => false));
  const view = useMemo((): SeaView => {
    const scale = Math.min(room.width / LEAST.width, room.height / LEAST.height) || 1;
    const height = room.height / scale;
    // What is left over is shared by the sky and the ground.
    return { scale, height, top: -Math.min(16, (height - LEAST.height) * 0.45) };
  }, [room]);
  const seen = room.width / view.scale;

  const isDriving = round.steering !== 'tanks';
  const controls: Control[] = ['up', 'down', ...(isDriving ? (['left', 'right'] as const) : []), ...(round.steering === 'rudder' ? (['rudder'] as const) : [])];
  /** Presses of the propeller and the rudder that the next step will carry out. */
  const presses = useRef<Control[]>([]);
  const hands = useHands({
    root, controls, space: 'rudder', disabled: env.paused || env.reveal,
    onDown(control) {
      api.sfx(control === 'up' || control === 'down' ? 'tap' : 'turn');
      if (control !== 'up' && control !== 'down') presses.current.push(control);
    },
  });
  const puff = usePuffs(api);
  const news = scene.whale ? S.whale : null;

  const { isThere, fact } = useFlight<Submarine>({
    env, api, round, root,
    news,
    size: `${room.width} ${room.height}`,
    start: () => newSubmarine(scene),
    step(before) {
      let now = before;
      for (const press of presses.current.splice(0)) if (now.phase !== 'arrived') now = press === 'rudder' ? turnRudder(now) : shift(now, press === 'right' ? 1 : -1);
      const held = hands.read();
      const { up, down } = held;
      puff(now.phase !== 'arrived' && Boolean(up || down), 0.6);
      return stepSubmarine(scene, now, held);
    },
    onStep(before, now) {
      if (now.taken === before.taken || now.taken.every((isTaken, i) => isTaken === before.taken[i])) return;
      setTaken(now.taken);
      api.sfx('collect');
      api.announce(isOpen(now) ? `${scene.whale ? t(S.whaleFree) : t(S.found, { n: n(now.taken.length) })} ${t(S.gateOpen)}` : t(S.found, { n: n(now.taken.filter(Boolean).length) }));
      if (isOpen(now)) {
        api.sfx('unlock');
        api.mascot('happy', 1600);
      }
    },
    draw(now) {
      const { scale, top } = view;
      const { length } = scene;
      const camera = seen >= length ? (length - seen) / 2 : clamp(now.x + now.vx * AHEAD - seen / 2, 0, length - seen);
      const shiftBy = (share: number) => `translate(${((-camera * share - MARGIN) * scale).toFixed(1)}px, 0)`;
      move(near, shiftBy(1));
      move(front, shiftBy(1));
      move(far, shiftBy(env.reducedMotion ? 1 : FAR));
      move(ship, `translate(${((now.x - camera + SUB_BOX.x) * scale).toFixed(2)}px, ${((now.y - top + SUB_BOX.y) * scale).toFixed(2)}px)`);
      move(body, `rotate(${clamp(now.vy * 1.5 + now.rudder * Math.max(0, now.vx) * 0.5, -20, 20).toFixed(1)}deg)`);
      const next = sightOf(scene, now, camera, camera + seen);
      see(next);
      if (next) {
        const { y } = scene.things[next.goal] ?? scene.gate;
        move(compass, `translate(${next.side === 'left' ? 6 : room.width - bubble - 6}px, ${levelOf((y - top) * scale, bubble, room.height).toFixed(1)}px)`);
      }
      const level = `translateY(${((1 - now.water) * 100).toFixed(1)}%)`;
      move(belly, level);
      move(tank, level);
      if (!root.current) return;
      const { dataset } = root.current;
      dataset.mood = now.laugh > 0 ? 'worry' : Math.abs(now.vy) > 6.8 ? 'doubt' : 'smile';
      dataset.speed = String(isDriving || now.phase === 'waiting' ? now.speed : 1);
      dataset.rudder = String(now.rudder);
      root.current.toggleAttribute('data-dark', scene.rock !== null && now.x > scene.rock[0].x + 6 && now.x < scene.rock[scene.rock.length - 1].x - 4);
    },
    advise(now): Advice {
      const { up, down, speed } = divePilot(scene, now);
      const deep: Advice | null = up ? { press: 'up', words: S.tipAir } : down ? { press: 'down', words: S.tipWater } : null;
      // First the way ahead, then the depth: otherwise the arrows would jump from one to the other.
      if (isDriving && speed !== now.speed && (!deep || Math.abs(speed - now.speed) > 1 || speed === 0)) return speed > now.speed ? { press: 'right', words: S.tipFaster } : { press: 'left', words: speed < 0 ? S.tipBack : S.tipSlower };
      return deep ?? { press: null, words: S.tipCoast };
    },
    isStuck: ({ x }) => x > scene.gate.x - 8,
  });

  const first = useMemo(() => {
    const { up, down } = divePilot(scene, newSubmarine(scene));
    return isDriving ? 'right' : down || !up ? 'down' : 'up';
  }, [scene, isDriving]);
  const wide = { height: room.height, width: (scene.length + 2 * MARGIN) * view.scale };
  return (
    <Console
      parts={parts} env={env} look="submarine" scene={S.seaScene} fact={isThere ? fact : null}
      left={
        <>
          <TankGauge water={tank} />
          <Grille />
          {isDriving && (
            <div className="pi-engine" data-rudder={round.steering === 'rudder' || undefined}>
              <SpeedLamps />
              {round.steering === 'rudder' && <HoldButton hands={hands} control="rudder" sign="rudder" label={S.rudder} tone="coral" />}
              <div className="pi-pair">
                <HoldButton hands={hands} control="left" sign="slower" label={S.slower} tone="white" />
                <HoldButton hands={hands} control="right" sign="faster" label={S.faster} tone="white" invites={first === 'right'} />
              </div>
            </div>
          )}
        </>
      }
      right={
        <>
          <HoldButton hands={hands} control="up" sign="air" label={S.air} tone="yellow" size="tall" invites={first === 'up'} />
          <HoldButton hands={hands} control="down" sign="water" label={S.water} tone="blue" size="tall" invites={first === 'down'} />
        </>
      }
    >
      <Water {...view} width={room.width} />
      <div ref={far} className="pi-thing" style={wide}>
        <Reef seed={round.seed} length={scene.length} view={view} />
      </div>
      <div ref={near} className="pi-thing" style={wide}>
        <SeaGround scene={scene} view={view} />
        <div className="pi-layer">
          <Things scene={scene} view={view} taken={taken} />
        </div>
      </div>
      <div ref={ship} className="pi-thing" style={{ width: SUB_BOX.width * view.scale, height: SUB_BOX.height * view.scale }}>
        <div className="pi-bounce">
          <div ref={body} className="pi-hull">
            <SubmarineDrawing water={belly} />
          </div>
        </div>
        <Arrows />
      </div>
      <div ref={front} className="pi-thing" style={wide}>
        <GateFront scene={scene} view={view} open={taken} />
      </div>
      <Compass ref={compass} sight={sight} isWhale={scene.whale !== null} />
      {news && (
        <p className="pi-note" dir={env.dir}>
          <span>{t(news)}</span>
        </p>
      )}
    </Console>
  );
}
