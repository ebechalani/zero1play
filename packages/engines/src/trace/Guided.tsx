// The first two levels, and all ways: a ball is led through the groove, and paint follows it.
import { useEffect, useEffectEvent, useId, useState, type PointerEvent, type ReactNode } from 'react';
import type { Difficulty, Resource } from '@zero1/core';
import type { Size, StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board } from './Board.tsx';
import { useSameFocus } from './focus.ts';
import { nameOf, paintOf } from './name.ts';
import { Arrows, Ball, BookLines, Filling, Groove, Hand, Paint, Starts } from './parts.tsx';
import { frameOf, wayRoom } from './room.ts';
import { lineOf, signOf, type SignName } from './sign.ts';
import type { Line } from './signs.ts';
import { toleranceOf, widthOf } from './size.ts';
import { HINTS, S } from './strings.ts';
import { isDot } from './track.ts';
import { useBall } from './useBall.ts';
import { Beside, Figure, matFor, Middle } from './Way.tsx';

interface GuidedProps {
  name: SignName;
  level: Difficulty;
  stage: Size;
  env: StageEnv;
  api: StageApi;
  traveller?: Resource;
  goal?: Resource;
  /** Ids of pictures that look to the left. */
  lookLeft: readonly string[];
  reward?: ReactNode;
  /** Who has tried in vain sees arrows and the hand from the beginning. */
  isLed?: boolean;
  onDone(): void;
}

/** Fingers are not smaller on small screens: in pixels. */
const FINGER = 24;
const GRIP = 44;
/** How big travellers are, in units of their way. */
const TALL: Record<Difficulty, number> = { 1: 40, 2: 35, 3: 30 };

export function Guided({ name, level, stage, env, api, traveller, goal, lookLeft, reward, isLed, onDone }: GuidedProps) {
  const { t, n, dir } = useLocale();
  const touch = useSameFocus<HTMLDivElement>();
  const id = useId();
  const isWay = name.alphabet === 'lines';
  // The way keeps its shape when somebody turns the tablet, and so nobody has to begin again.
  const [sign] = useState(() => (isWay ? lineOf(name.sign as Line, wayRoom(stage, name.sign), dir === 'rtl') : signOf(name)));
  const { tracks } = sign;
  const frame = frameOf(sign, name, level, stage);
  const { unit, view } = frame;
  const width = widthOf(sign, level);
  const tolerance = Math.max(toleranceOf(sign, level), FINGER / unit);
  const isEasy = level === 1;
  const isGuided = isEasy || isLed || env.hint > 0;

  const tell = (isTap: boolean) => void api.say(isTap ? HINTS.dot : env.hint > 1 ? HINTS.watch : isWay ? HINTS.way : HINTS.ball);
  const explain = useEffectEvent(() => {
    // A hint that was asked for says it anyway, and a solution that is being shown leaves nothing to do.
    if (isLed && env.hint === 0 && !env.paused && !env.reveal) tell(isDot(tracks[0]));
  });
  useEffect(explain, []);

  const { stroke, isDone, drawing, ball, hand, on } = useBall({
    tracks, tolerance, env, api,
    onHint: tell,
    reach: Math.max(GRIP / unit, isWay ? TALL[level] * 0.7 : 0),
    isShown: isGuided,
    patience: isEasy ? 2 : 1,
    toUnits: ({ clientX, clientY }: PointerEvent) => {
      const { left, top } = drawing.current!.getBoundingClientRect();
      return { x: view.left + (clientX - left) / unit, y: view.top + (clientY - top) / unit };
    },
    onSlip: (stroke) => api.attempt({ question: `stroke-${stroke}`, correct: false }),
    onStroke: (stroke, isOwn) => {
      const isLast = stroke + 1 === tracks.length;
      if (isOwn) api.attempt({ question: `stroke-${stroke}`, correct: true });
      api.announce(isLast ? (isWay ? t(S.arrived) : t(S.done, { name: t(nameOf(name)) })) : t(S.stroke, { n: n(stroke + 2), count: n(tracks.length) }));
      if (isLast) onDone();
    },
  });

  // In calm mode no hand moves, and arrows show the way.
  const mat = isWay ? matFor(traveller) : 'board';
  const [first] = tracks;
  const size = Math.max(width * 0.62, 13 / unit);
  return (
    <div ref={touch} className="tr-touch" role="application" tabIndex={0} aria-label={isWay ? t(S.way) : t(S.sign, { name: t(nameOf(name)) })} {...on}>
      <Board
        frame={frame}
        mat={mat}
        paint={isWay ? 'yellow' : paintOf(name)}
        drawing={drawing}
        reward={reward}
        isDone={isDone}
        above={!isDone && <Hand ref={hand} size={Math.max(width * 0.55, 13 / unit)} />}
        over={
          isWay && (
            <>
              <Figure resource={goal} size={TALL[level] * 1.05} at={first.points.at(-1)!} isHappy={isDone}><Nest /></Figure>
              <Figure ref={ball} resource={traveller} size={TALL[level]} at={first.points[0]} looksLeft={traveller && lookLeft.includes(traveller.id)} isHappy={isDone} isCalling={!isDone}><Bead /></Figure>
            </>
          )
        }
      >
        {mat !== 'board' && <Beside mat={mat} frame={frame} track={first} width={width} seed={name.sign.length * 31 + name.sign.charCodeAt(0)} />}
        {!isEasy && <BookLines sign={sign} left={view.left + 6} right={view.left + view.width - 6} />}
        <Groove tracks={tracks} width={width} />
        {isWay && <Middle track={first} width={width} />}
        {!isDone && isGuided && (!isWay || env.reducedMotion) && <Arrows track={tracks[stroke]} width={width} />}
        <g className="tr-sign" data-done={isDone || undefined}>
          {isDone && !isWay && <Filling sign={sign} name={name.sign} />}
          <Paint tracks={tracks} width={width * (isWay ? 0.62 : 1)} grows />
        </g>
        {!isDone && !isWay && <Starts tracks={tracks} from={stroke} size={Math.max(width * 0.4, 9 / unit)} n={n} />}
        {!isDone && !isWay && <Ball ref={ball} size={size} at={first.points[0]} id={`${id}-ball`} />}
      </Board>
    </div>
  );
}

/** Without pictures, a ball rolls into a star. */
const Bead = () => (
  <svg viewBox="-12 -12 24 24" className="tr-picture">
    <circle cy="1.2" r="9.5" fill="#A92B55" />
    <circle r="9.5" fill="#FF6B6B" />
    <ellipse cx="-3.6" cy="-4.8" rx="2.7" ry="1.5" transform="rotate(-30 -3.6 -4.8)" fill="#FFD9D3" />
    <g fill="var(--color-ink)"><ellipse cx="-3" rx="1.2" ry="1.7" /><ellipse cx="3" rx="1.2" ry="1.7" /></g>
    <path d="M-2.2 3.2Q0 5.6 2.2 3.2" stroke="var(--color-ink)" strokeWidth="1.1" strokeLinecap="round" fill="none" />
  </svg>
);
const STAR = 'M0-9.5L2.9-3.6L9.3-2.8L4.6 1.7L5.8 8.1L0 5L-5.8 8.1L-4.6 1.7L-9.3-2.8L-2.9-3.6Z';
const Nest = () => (
  <svg viewBox="-12 -12 24 24" className="tr-picture">
    <g strokeLinejoin="round" strokeWidth="3">
      <path d={STAR} transform="translate(0 1.3)" fill="#C9620F" stroke="#C9620F" />
      <path d={STAR} fill="#FBBF24" stroke="#FBBF24" />
      <path d={STAR} transform="translate(-0.6 -0.9) scale(0.66)" fill="#FFE08A" stroke="#FFE08A" />
    </g>
  </svg>
);
