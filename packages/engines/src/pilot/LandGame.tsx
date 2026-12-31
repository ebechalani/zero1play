import { useMemo, useRef } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { clamp } from '../kit/pictures.ts';
import { Arrows, Console, Grille, HoldButton, useConsole } from './Console.tsx';
import { Gauge, needleAt } from './Gauge.tsx';
import { dangerOf, LAND, landPilot, landScene, moodOf, newLander, padAt, stepLander, type Lander, type LandRound, type Room } from './land.ts';
import { FarHills, Ground, Pad, PAD_BOX, PullSign, Sky, type View } from './LandScene.tsx';
import type { PilotConfig } from './logic.ts';
import { LANDER_BOX, LanderDrawing } from './Ship.tsx';
import { S } from './strings.ts';
import { move, usePuffs } from './screen.ts';
import { useFlight, type Advice } from './useFlight.ts';
import { useHands } from './useHeld.ts';

/** More ground than this would only take away sky. */
const DEEPEST = 12;

/** The whole scene fits in, and what is left shows more sky, more ground and more land to the sides. */
function viewOf(width: number, height: number): View {
  const scale = Math.min(width / LAND.width, height / LAND.height);
  const [w, h] = [width / scale, height / scale];
  const bottom = LAND.height + Math.min(DEEPEST, (h - LAND.height) * 0.3);
  return { left: (LAND.width - w) / 2, top: bottom - h, width: w, height: h, scale };
}

export function LandGame({ round, env, api }: StageProps<PilotConfig, LandRound>) {
  const { t } = useLocale();
  const parts = useConsole(env.scale);
  const { root, room, plan } = parts;
  const [ship, body, pad, far] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const needle = useRef<SVGGElement>(null);
  const scene = useMemo(() => landScene(round), [round]);
  const view = useMemo(() => viewOf(room.width, room.height), [room]);
  const free: Room = { left: view.left, right: view.left + view.width, top: view.top };
  const hands = useHands({ root, controls: round.sideways ? ['up', 'left', 'right'] : ['up'], space: 'up', disabled: env.paused || env.reveal, onDown: () => api.sfx('tap') });
  const puff = usePuffs(api);
  const news = round.place === 'moon' ? null : S[round.place];

  const { isThere, fact } = useFlight<Lander>({
    env, api, round, root,
    news,
    size: `${room.width} ${room.height}`,
    start: () => newLander(scene, room.width > 0 ? free : undefined),
    step(now) {
      const { up, left, right } = hands.held.current;
      puff(now.phase !== 'arrived' && Boolean(up || left || right), up ? 1 : 0.5);
      return stepLander(scene, now, hands.held.current, free);
    },
    draw(now) {
      const at = (x: number, y: number) => `translate(${((x - view.left) * view.scale).toFixed(2)}px, ${((y - view.top) * view.scale).toFixed(2)}px)`;
      const danger = now.phase === 'arrived' ? 0 : dangerOf(scene, now);
      move(ship, at(now.x + LANDER_BOX.x, now.y - LANDER_BOX.feet));
      move(body, `rotate(${now.phase === 'arrived' ? 0 : clamp(now.vx * 1.3, -14, 14).toFixed(1)}deg)`);
      move(pad, at(padAt(scene, now.time).x - scene.pad.width / 2 - PAD_BOX.beside, scene.pad.y - PAD_BOX.over));
      if (!env.reducedMotion) move(far, `translate(${(-(now.x - LAND.width / 2) * 0.06 * view.scale).toFixed(1)}px, 0)`);
      move(needle, `rotate(${needleAt(danger).toFixed(1)}deg)`);
      if (root.current) root.current.dataset.mood = now.laugh > 0 ? 'worry' : moodOf(danger);
    },
    advise(now): Advice {
      if (now.phase === 'waiting') return { press: 'up', words: S.tipFlame };
      const { up, left, right } = landPilot(scene, now);
      if (up) return { press: 'up', words: S.tipFlame };
      return left || right ? { press: left ? 'left' : 'right', words: S.tipArrow } : { press: null, words: S.tipSink };
    },
    isGentle: ({ isSoft }) => isSoft,
  });

  const size = (width: number, height: number) => ({ width: width * view.scale, height: height * view.scale });
  const pull = <PullSign place={round.place} />;
  return (
    <Console
      parts={parts} env={env} look="land" scene={S.landScene} fact={isThere ? fact : null}
      left={
        <>
          <Gauge needle={needle} />
          <Grille />
          {round.sideways && (
            <div className="pi-pair">
              <HoldButton hands={hands} control="left" sign="left" label={S.left} tone="white" />
              <HoldButton hands={hands} control="right" sign="right" label={S.right} tone="white" />
            </div>
          )}
        </>
      }
      right={
        <>
          {plan.side === 'beside' && pull}
          <Grille />
          <HoldButton hands={hands} control="up" sign="flame" label={S.engine} tone="coral" size="big" invites />
        </>
      }
    >
      <Sky scene={scene} view={view} />
      <div ref={far} className="pi-layer">
        <FarHills scene={scene} view={view} />
      </div>
      <Ground scene={scene} view={view} />
      <div ref={pad} className="pi-thing" style={size(scene.pad.width + 2 * PAD_BOX.beside, PAD_BOX.over + PAD_BOX.under)}>
        <Pad width={scene.pad.width} isMoving={round.moving} />
      </div>
      <div ref={ship} className="pi-thing" style={size(LANDER_BOX.width, LANDER_BOX.height)}>
        <div className="pi-bounce">
          <div ref={body} className="pi-ship">
            <LanderDrawing />
          </div>
        </div>
        <Arrows />
      </div>
      {plan.side === 'below' && pull}
      {news && (
        <p className="pi-note" dir={env.dir}>
          <span>{t(news)}</span>
        </p>
      )}
    </Console>
  );
}
