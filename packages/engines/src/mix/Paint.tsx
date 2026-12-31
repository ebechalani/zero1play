import { useCallback, useMemo, useRef, type CSSProperties, type PointerEvent } from 'react';
import { usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useFirstFocus, WATCH_KEYS } from '../counting/counting.ts';
import { Bubble } from './Bubble.tsx';
import { toCss, type Rgb } from './color.ts';
import { Friend } from './Friend.tsx';
import { placed, planPaintStage } from './layout.ts';
import type { MixConfig } from './logic.ts';
import { nameOf } from './names.ts';
import { Palette, SpongeToy, WELL } from './Palette.tsx';
import { mixPaint, only, PAINTS, type Paint as Color } from './pigments.ts';
import type { PaintRound } from './rounds.ts';
import { COLORS, S } from './strings.ts';
import { Tube, TubeShades } from './Tube.tsx';
import { usePaint } from './usePaint.ts';
import { usePool } from './usePool.ts';

/** The chameleon before it has any colour: unpainted wood of a toy. */
const BARE: Rgb = [0.83, 0.8, 0.74];
/** Milliseconds until a drop has reached the palette. */
const FALLING = 260;

export function Paint({ round, roundIndex, env, api }: StageProps<MixConfig, PaintRound>) {
  const { t } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spoon = useRef<HTMLSpanElement>(null);
  const tubes = useRef<Partial<Record<Color, HTMLButtonElement | null>>>({});
  const { width, height } = useStageSize(stage);
  const plan = useMemo(() => (width > 0 ? planPaintStage({ width, height, scale: env.scale, tubes: round.tubes.length }) : null), [width, height, env.scale, round.tubes.length]);
  const well = { width: (plan?.palette.width ?? 0) * WELL.width, height: (plan?.palette.height ?? 0) * WELL.height };
  const pool = usePool(canvas, spoon, { room: round.room, ...well, speed: env.speed, isCalm: env.reducedMotion });

  const drip = useCallback((paint: Color, place: { x: number; y: number }, landed: () => void) => {
    const [tube, target] = [tubes.current[paint], canvas.current];
    if (env.reducedMotion || !tube || !target) return landed();
    const [from, to, around] = [tube.getBoundingClientRect(), target.getBoundingClientRect(), stage.current!.getBoundingClientRect()];
    // The screen of a teacher may be zoomed, and the stage with it.
    const zoom = around.width / stage.current!.clientWidth;
    const drop = document.createElement('span');
    drop.className = 'mix-falling';
    drop.style.background = toCss(mixPaint(only(paint)));
    const start = { x: (from.x + from.width / 2 - around.x) / zoom, y: (from.bottom - around.y) / zoom };
    const end = { x: (to.x + (to.width * (1 + place.x)) / 2 - around.x) / zoom, y: (to.y + (to.height * (1 + place.y)) / 2 - around.y) / zoom };
    stage.current!.append(drop);
    const fall = drop.animate([{ transform: `translate(${start.x}px, ${start.y}px) scale(0.5)` }, { transform: `translate(${(start.x + end.x) / 2}px, ${start.y + (end.y - start.y) * 0.3}px) scale(1, 1.15)`, offset: 0.4 }, { transform: `translate(${end.x}px, ${end.y}px) scale(1.1)` }], { duration: FALLING / env.speed, easing: 'ease-in' });
    fall.onfinish = () => {
      drop.remove();
      if (stage.current) landed();
    };
  }, [env.reducedMotion, env.speed]);

  const game = usePaint({ round, env, api, pool, drip, friend: () => stage.current!.querySelector('.mix-friend') });
  const wipe = usePress<HTMLButtonElement>(game.wipe);
  useFirstFocus(stage, plan !== null, '[data-tube]');

  /* The finger is the spoon: it goes around, and when it leaves the spoon goes on by itself. */
  const stirring = useRef<{ id: number; angle: number | null } | null>(null);
  const angleAt = ({ clientX, clientY, currentTarget }: PointerEvent<HTMLElement>) => {
    const { x, y, width, height } = currentTarget.getBoundingClientRect();
    const [dx, dy] = [(clientX - x) / width - 0.5, (clientY - y) / height - 0.5];
    // Right in the middle nobody can say where the finger is.
    return Math.hypot(dx, dy) < 0.06 ? null : Math.atan2(dy, dx);
  };
  const dish = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (!game.isActive || stirring.current) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      stirring.current = { id: event.pointerId, angle: angleAt(event) };
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      const hand = stirring.current;
      if (hand?.id !== event.pointerId || !game.hasFresh) return;
      const angle = angleAt(event);
      if (angle !== null && hand.angle !== null) {
        const by = Math.atan2(Math.sin(angle - hand.angle), Math.cos(angle - hand.angle));
        if (pool.turn(by)) {
          stirring.current = null;
          return game.stir();
        }
      }
      hand.angle = angle ?? hand.angle;
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      if (stirring.current?.id !== event.pointerId) return;
      stirring.current = null;
      game.stir();
    },
    onPointerCancel() {
      if (!stirring.current) return;
      stirring.current = null;
      game.stir();
    },
    /** Keys and screen readers. A click with a pointer was already dealt with. */
    onClick: ({ detail }: { detail: number }) => detail === 0 && game.stir(),
  };

  if (!plan) return <div ref={stage} className="mix-stage" />;
  const goal = mixPaint(round.wanted);
  const invites = env.difficulty === 1 && roundIndex === 0 && game.total === 0 && game.isActive && !game.advice;
  return (
    <div ref={stage} className="mix-stage" data-medium="paint" style={{ '--z1-speed': env.speed } as CSSProperties} {...WATCH_KEYS}>
      <TubeShades />
      <p className="sr-only">{t(S.goal, { color: t(COLORS[nameOf(goal)]) })}</p>
      <span className="mix-place" style={{ ...placed(plan.friend), '--tall': `${plan.friend.height}px` } as CSSProperties}>
        <Friend on="pot" wanted={toCss(goal)} name={t(COLORS[nameOf(goal)])} skin={toCss(game.skin ?? BARE)} mood={game.verdict?.mood ?? 'curious'} />
      </span>
      <Bubble box={plan.bubble} color={game.skin} text={game.verdict?.text ?? null} dream={{ color: goal, parts: round.room === 2 ? 2 : 1 }} />

      <div className="mix-shelf" dir="ltr" style={{ ...placed(plan.shelf), '--tally': `${plan.tally}px`, '--label': `${plan.tally * 0.52}px` } as CSSProperties}>
        <span className="mix-rail" aria-hidden />
        {round.tubes.map((paint) => {
          const i = PAINTS.indexOf(paint);
          return (
            <Tube
              key={paint}
              ref={(tube) => void (tubes.current[paint] = tube)}
              paint={paint}
              count={game.now[i]}
              wanted={game.recipe?.[i] ?? null}
              room={round.room}
              way={game.advice?.index === i ? game.advice.way : undefined}
              invites={invites}
              isActive={game.isActive}
              onSqueeze={() => game.squeeze(paint)}
              onTakeBack={() => game.takeBack(paint)}
            />
          );
        })}
      </div>

      <div className="mix-palette" dir="ltr" style={placed(plan.palette)}>
        <Palette />
        <canvas ref={canvas} aria-hidden style={{ left: `${WELL.x * 100}%`, top: `${WELL.y * 100}%`, width: `${WELL.width * 100}%`, height: `${WELL.height * 100}%` }} />
        <button type="button" className="mix-dish" aria-label={t(S.stir)} aria-disabled={!game.hasFresh || !game.isActive} data-calls={game.callsSpoon || undefined} style={{ left: `${WELL.x * 100}%`, top: `${WELL.y * 100}%`, width: `${WELL.width * 100}%`, height: `${WELL.height * 100}%` }} {...dish} />
        <span ref={spoon} className="mix-spoon" data-calls={game.callsSpoon || undefined} aria-hidden>
          <svg viewBox="0 0 60 200">
            <path d="M22 78L25 188A6 6 0 0 0 37 188L38 78Z" fill="#C98A4B" transform="translate(2 0)" />
            <path d="M22 78L25 188A5.500 5.500 0 0 0 35 188L38 78Z" fill="#F2C078" />
            <path d="M30 2C50 2 56 24 54 48C52 74 42 92 30 92C18 92 8 74 6 48C4 24 10 2 30 2Z" fill="#C98A4B" />
            <path d="M29 2C47 2 53 24 51 48C49 72 40 89 29 89C18 89 8 72 6 48C4 24 10 2 29 2Z" fill="#FFDCA3" />
            <path d="M16 20Q12 40 18 60" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
          </svg>
        </span>
      </div>
      <button type="button" className="mix-sponge" aria-label={t(S.wipe)} aria-disabled={game.total === 0 || !game.isActive} data-calls={game.callsSponge || undefined} style={placed(plan.sponge)} {...wipe}>
        <SpongeToy />
      </button>
    </div>
  );
}
