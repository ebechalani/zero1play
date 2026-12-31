import { useMemo, useRef } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { clamp } from '../kit/pictures.ts';
import { Arrows, Console, HoldButton, useConsole } from './Console.tsx';
import type { PilotConfig } from './logic.ts';
import { CRAFT, lookAhead, newCraft, planetsScene, planRoute, routePilot, SPACE, stepCraft, type Craft, type PlanetsRound, type Route } from './planets.ts';
import { PLANET_REACH, PlanetDrawing, Stars, STATION_REACH, StationDrawing } from './PlanetsScene.tsx';
import { CRAFT_BOX, CraftDrawing, LANDER_BOX, LanderDrawing } from './Ship.tsx';
import { move, usePuffs } from './screen.ts';
import { S } from './strings.ts';
import { useFlight, type Advice } from './useFlight.ts';
import { useHands } from './useHeld.ts';

/** The dots ahead of the ship: where it goes when nobody steers. */
const DOTS = 7;
const EVERY = 0.32;
/** Pictures of the screen between two looks ahead. */
const REST = 5;
/** Seconds for which a way that was found stays good. */
const FRESH = 1.5;
/** How much bigger the ship is drawn than it is, for small screens. */
const BIG = 1.2;

export function PlanetsGame({ round, env, api }: StageProps<PilotConfig, PlanetsRound>) {
  const parts = useConsole(env.scale);
  const { root, room } = parts;
  const [ship, body, stars, dots] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const scene = useMemo(() => planetsScene(round), [round]);
  /** In a high window the way leads upwards, and the child steers to the left and to the right. */
  const isUpwards = room.height > room.width;
  const scale = isUpwards ? Math.min(room.width / SPACE.across, room.height / SPACE.along) : Math.min(room.width / SPACE.along, room.height / SPACE.across);
  const [less, more] = isUpwards ? (['left', 'right'] as const) : (['up', 'down'] as const);
  const hands = useHands({ root, controls: ['up', 'down', 'left', 'right'], space: null, disabled: env.paused || env.reveal, onDown: () => api.sfx('tap') });
  const puff = usePuffs(api);
  const plan = useRef<{ route: Route | null; at: number; bumps: number } | null>(null);
  const frames = useRef(0);

  /** From the ways along and across to pixels of the window. */
  const pixels = (along: number, across: number) => {
    const [a, b] = [(along - SPACE.along / 2) * scale, (across - SPACE.across / 2) * scale];
    return isUpwards ? { x: room.width / 2 + b, y: room.height / 2 - a } : { x: room.width / 2 + a, y: room.height / 2 + b };
  };
  const { isThere, fact } = useFlight<Craft>({
    env, api, round, root,
    size: `${room.width} ${room.height}`,
    start: () => newCraft(scene),
    step(now) {
      const held = hands.read();
      const { up, down, left, right } = held;
      puff(now.phase !== 'arrived' && Boolean(up || down || left || right), 0.7);
      return stepCraft(scene, now, held);
    },
    draw(now) {
      const { x, y } = pixels(now.along, now.across);
      const heading = now.back > 0 || now.phase !== 'flying' ? 0 : clamp((Math.atan2(now.vb, Math.max(4, now.va)) * 180) / Math.PI, -50, 50);
      move(ship, `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`);
      move(body, `rotate(${heading.toFixed(1)}deg)`);
      if (!env.reducedMotion) move(stars, `translate(${((room.width / 2 - x) * 0.02).toFixed(1)}px, ${((room.height / 2 - y) * 0.02).toFixed(1)}px)`);
      if (root.current) {
        root.current.dataset.mood = now.laugh > 0 ? 'worry' : now.back > 0 ? 'doubt' : 'smile';
        root.current.toggleAttribute('data-beam', now.bumps > 0);
      }
      if (frames.current++ % REST > 0 && now.phase !== 'waiting') return;
      const points = now.back > 0 || now.phase === 'arrived' ? [] : lookAhead(scene, now, DOTS, EVERY);
      [...(dots.current?.children ?? [])].forEach((dot, i) => {
        const point = points[i] && pixels(points[i].along, points[i].across);
        (dot as HTMLElement).style.opacity = point ? String(1 - i * 0.1) : '0';
        if (point) (dot as HTMLElement).style.transform = `translate(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px) scale(${1 - i * 0.07})`;
      });
    },
    advise(now): Advice {
      const known = plan.current;
      if (!known?.route || now.bumps !== known.bumps || now.time - known.at > FRESH) {
        const from = now.phase === 'flying' && now.back === 0 ? now : newCraft(scene);
        plan.current = { route: planRoute(scene, from) ?? known?.route ?? null, at: now.time, bumps: now.bumps };
      }
      const held = plan.current?.route ? routePilot(scene, now, plan.current.route) : {};
      const press = held.up ? less : held.down ? more : null;
      return { press: now.phase === 'waiting' ? (press ?? less) : press, words: press || now.phase === 'waiting' ? S.tipArrow : S.tipCoast };
    },
  });

  const place = (along: number, across: number, reach: number) => {
    const { x, y } = pixels(along, across);
    return { left: x - reach * scale, top: y - reach * scale, width: 2 * reach * scale, height: 2 * reach * scale };
  };
  const { station } = scene;
  // Upwards it flies as it lands, and to the right it lies on its side. Its middle is where it is.
  const box = isUpwards ? { ...LANDER_BOX, y: LANDER_BOX.y - 8 } : CRAFT_BOX;
  const big = (isUpwards ? 0.86 : BIG) * scale;
  return (
    <Console
      parts={parts} env={env} look="planets" scene={S.planetsScene} fact={isThere ? fact : null}
      right={
        <>
          <HoldButton hands={hands} control={less} sign={less} label={S[less]} tone="yellow" size="big" invites />
          <HoldButton hands={hands} control={more} sign={more} label={S[more]} tone="yellow" size="big" invites />
        </>
      }
    >
      <div ref={stars} className="pi-layer">
        <Stars seed={round.seed} width={room.width} height={room.height} />
      </div>
      {scene.planets.map((planet) => (
        <div key={planet.look} className="pi-planet" style={place(planet.along, planet.across, planet.radius * PLANET_REACH)}>
          <PlanetDrawing planet={planet} isFlowing={!env.reducedMotion} />
        </div>
      ))}
      <div className="pi-planet" style={place(station.along, station.across, (station.radius / 10) * STATION_REACH)}>
        <StationDrawing beam={isUpwards ? 'rotate(-90)' : ''} />
      </div>
      <div ref={dots} className="pi-dots">
        {Array.from({ length: DOTS }, (_, i) => (
          <i key={i} style={{ width: 2.6 * scale, height: 2.6 * scale, margin: -1.3 * scale }} />
        ))}
      </div>
      <div ref={ship} className="pi-thing" style={{ width: 0, height: 0 }}>
        <div ref={body} className="pi-craft" style={{ left: box.x * big, top: box.y * big, width: box.width * big, height: box.height * big }}>
          <div className="pi-bounce">{isUpwards ? <LanderDrawing /> : <CraftDrawing />}</div>
        </div>
        <div className="pi-around" style={{ width: 2 * CRAFT * scale, height: 2 * CRAFT * scale }}>
          <Arrows />
        </div>
      </div>
    </Console>
  );
}
