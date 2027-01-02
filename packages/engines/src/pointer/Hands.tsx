import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import type { Expression } from '@zero1/core';
import { CharacterView, heard, useEnding, useLater, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './hands.css';
import { Invite, useInvite } from './Invite.tsx';
import { noRepeat } from './keys.ts';
import type { PointerConfig } from './logic.ts';
import type { HandsRound, Side } from './plan.ts';
import { S } from './strings.ts';
import { kindTime, meet, patienceOf, press, type Presses } from './together.ts';
import { ARROWS, BALLS, LAUGH, PAD, PAW } from './toys.ts';

const SIDES: Side[] = ['left', 'right'];
const KEYS: Partial<Record<string, Side>> = { ShiftLeft: 'left', ShiftRight: 'right', ArrowLeft: 'left', ArrowRight: 'right' };
/** Time for children who can press only one thing after the other. */
const ONE_BY_ONE = 4000;
/** One way of the ball. */
const FLIGHT = 620;
/** In calm mode nothing flies. So long the bubbles show how it went. */
const CALM = 1200;

/** Both pads at the same moment throw the ball to the friend, who throws it back. */
export function Hands({ round, roundIndex, env, api }: Omit<StageProps<PointerConfig, HandsRound>, 'roundCount'>) {
  const { t, n } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const friend = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(root);

  const [throws, setThrows] = useState(0);
  const [tries, setTries] = useState(0);
  const [down, setDown] = useState<Record<Side, boolean>>({ left: false, right: false });
  const [gap, setGap] = useState<number | null>(null);
  const [mood, setMood] = useState<Expression>('idle');
  const [isHeard, setIsHeard] = useState(false);
  const presses = useRef<Presses>({});
  /** The ball is in the air. */
  const isFlying = useRef(false);
  /** Misses in a row. */
  const [misses, setMisses] = useState(0);
  const allowed = env.tapMode ? ONE_BY_ONE : kindTime(round.within, misses);
  const isDone = throws >= round.throws;
  const isInviting = (useInvite(env, roundIndex === 0, tries) || misses > 1) && !isDone;
  const pause = 1 / env.speed;
  const { later, wait } = useLater(env.held);

  /* ---------- The ball. Its places are parts of the stage. ---------- */

  const ballSize = Math.min(height * 0.24, width * 0.24, 210 * env.scale);
  const isTall = width < height * 0.9;
  const rest = { x: width / 2, y: height * (isTall ? 0.74 : 1) - ballSize * 0.62 };
  const friendHigh = Math.min(height * (isTall ? 0.35 : 0.56), width * 0.6, 540 * env.scale);
  const friendTop = isTall ? height * 0.1 : 0;
  const hands = { x: width / 2, y: friendTop + friendHigh * 0.72 };

  const fly = async (points: [number, number, number, number][], duration: number, easing: string) => {
    if (env.reducedMotion) return;
    const frames = points.map(([x, y, scale, turn]) => ({ transform: `translate(${x - rest.x}px, ${y - rest.y}px) scale(${scale}) rotate(${turn}deg)` }));
    await ball.current?.animate(frames, { duration: duration * pause, easing, fill: 'forwards' }).finished.catch(() => {});
    // Ends here when the child has left in the meantime.
    await wait(0);
  };

  const release = useEffectEvent(async () => {
    const result = meet(presses.current, allowed);
    if (result.kind === 'waiting') return;
    isFlying.current = true;
    presses.current = {};
    setGap(result.gap);
    setTries((count) => count + 1);
    const isRight = result.kind === 'both';
    api.attempt({ question: `throw-${throws}`, correct: isRight });
    if (isRight) await good();
    else await crooked(result.gap > 0 ? 1 : -1);
    // The last ball stays with the friend.
    if (isRight && throws + 1 >= round.throws) return;
    isFlying.current = false;
    // Two quick hands were there before the ball. It flies again at once. Mere drumming is forgotten, and so is one hand long ago.
    const early = meet(presses.current, allowed);
    if (early.kind === 'both') void release();
    else if (early.kind === 'late' || performance.now() - Math.max(...Object.values(presses.current)) > patienceOf(allowed)) presses.current = {};
  });

  const good = async () => {
    setMisses(0);
    const top = Math.min(hands.y, rest.y) - height * 0.1;
    await fly([[rest.x, rest.y, 1, 0], [rest.x, rest.y - (rest.y - top) * 0.7, 0.9, 160], [hands.x, top, 0.74, 260], [hands.x, hands.y, 0.68, 340]], FLIGHT, 'cubic-bezier(0.25, 0.6, 0.6, 1)');
    api.note([67, 69, 71, 72, 74, 76, 79, 81][throws % 8], { instrument: 'marimba' });
    setMood('celebrating');
    api.sparkle(friend.current);
    const isLast = throws + 1 >= round.throws;
    setThrows(throws + 1);
    if (isLast) return void heard(undefined, env.speed).then(() => later(() => setIsHeard(true), 0));
    await wait(env.reducedMotion ? CALM : 420 * pause);
    setMood('waving');
    await fly([[hands.x, hands.y, 0.68, 340], [hands.x, hands.y - height * 0.08, 0.72, 280], [rest.x, rest.y, 1, 0]], FLIGHT, 'cubic-bezier(0.4, 0, 0.75, 0.8)');
    api.note(60, { instrument: 'handdrum', volume: 0.5 });
    setGap(null);
    setMood('idle');
  };

  /** Only one hand pushed first, so the ball flies to the other side, bounces and comes back. */
  const crooked = async (way: -1 | 1) => {
    setMisses((count) => count + 1);
    setMood('surprised');
    if (!env.reducedMotion) later(() => api.sfx('bump'), 500 * pause);
    const far = Math.min(width * 0.34, 380 * env.scale) * way;
    await fly(
      [[rest.x, rest.y, 1, 0], [rest.x + far * 0.6, rest.y - height * 0.32, 0.95, way * 200], [rest.x + far, rest.y - height * 0.2, 0.95, way * 320], [rest.x + far * 0.55, rest.y - height * 0.3, 0.95, way * 200], [rest.x, rest.y, 1, 0], [rest.x, rest.y - height * 0.05, 1, 0], [rest.x, rest.y, 1, 0]],
      1250,
      'ease-in-out',
    );
    await wait(env.reducedMotion ? CALM : 250 * pause);
    setGap(null);
    setMood('idle');
  };

  /* ---------- The pads ---------- */

  const push = useEffectEvent((side: Side, at: number) => {
    if (env.paused || isDone) return;
    setDown((before) => ({ ...before, [side]: true }));
    api.note(side === 'left' ? 55 : 59, { instrument: 'kalimba', volume: 0.6 });
    presses.current = press(presses.current, side, at);
    if (!isFlying.current) void release();
  });
  const lift = (side: Side) => setDown((before) => ({ ...before, [side]: false }));
  /** One hand alone waits for a while. Then its pad forgets it, so that everybody can start anew. */
  const forget = useEffectEvent(() => {
    // While the ball is in the air, it is asked for when the ball is back.
    if (!isFlying.current) presses.current = {};
  });
  useEffect(() => later(() => forget(), patienceOf(allowed)), [down, allowed, later]);

  useEffect(() => {
    const listen = (event: globalThis.KeyboardEvent) => {
      const side = KEYS[event.code] ?? KEYS[event.key];
      if (!side || event.repeat) return;
      if (event.type === 'keydown') push(side, event.timeStamp);
      else lift(side);
    };
    // A window that loses the keyboard never hears the key come up.
    const drop = () => setDown({ left: false, right: false });
    window.addEventListener('keydown', listen);
    window.addEventListener('keyup', listen);
    window.addEventListener('blur', drop);
    return () => {
      window.removeEventListener('keydown', listen);
      window.removeEventListener('keyup', listen);
      window.removeEventListener('blur', drop);
    };
  }, []);
  useEnding(isDone, isHeard, env, api);

  const padProps = (side: Side) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button > 0) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      push(side, event.timeStamp);
    },
    onPointerUp: () => lift(side),
    onPointerCancel: () => lift(side),
    onKeyDown: (event: KeyboardEvent) => {
      if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
      event.preventDefault();
      push(side, event.timeStamp);
    },
    onKeyUp: () => lift(side),
  });
  /** How far apart the two hands were, from 0 (together) to 1. The bubbles of the meter show it. */
  const apart = gap === null ? 1 : Math.min(1, Math.abs(gap) / Math.max(allowed * 2, 600));
  const isGood = gap !== null && Math.abs(gap) <= allowed;
  return (
    <div className="ptr-hands" dir="ltr" ref={root} style={{ '--speed': env.speed, '--ball': `${ballSize}px`, '--rest': `${rest.y - ballSize / 2}px` } as CSSProperties} {...noRepeat}>
      {width > 0 && (
        <>
          <div className="ptr-mate" ref={friend} style={{ height: friendHigh, top: friendTop }}>
            <CharacterView id={env.friend} expression={mood} still={env.reducedMotion} />
          </div>
          <ol className="ptr-count" role="img" aria-label={t(S.throws, { n: n(throws), all: n(round.throws) })}>
            {Array.from({ length: round.throws }, (_, i) => (
              <li key={i} data-on={i < throws || undefined}>
                <Drawing svg={BALLS[round.ball]} />
              </li>
            ))}
          </ol>
          <div className="ptr-meter" data-shown={gap !== null || undefined} data-good={isGood || undefined} style={{ '--left': gap !== null && gap < 0 && !isGood ? apart : 0, '--right': gap !== null && gap > 0 && !isGood ? apart : 0 } as CSSProperties} aria-hidden>
            <i data-side="left" />
            <b />
            <i data-side="right" />
          </div>
          <span className="ptr-ball" style={{ left: rest.x - ballSize / 2, top: rest.y - ballSize / 2 }}>
            <span ref={ball}>
              <Drawing svg={BALLS[round.ball]} />
              {mood === 'surprised' && <Drawing svg={LAUGH} />}
            </span>
          </span>
          {SIDES.map((side) => (
            <button key={side} type="button" className="ptr-pad" data-pad={side} data-down={down[side] || undefined} aria-label={t(side === 'left' ? S.leftPad : S.rightPad)} {...padProps(side)}>
              <Drawing svg={PAD[side].base} />
              <span>
                <Drawing svg={PAD[side].top} />
                <Drawing className="ptr-paw" svg={PAW} />
                <Drawing className="ptr-key" svg={ARROWS[side]} />
              </span>
            </button>
          ))}
          {isInviting && SIDES.map((side) => <Invite key={side} gesture="tap" size={Math.min(130, Math.max(70, width * 0.11))} style={{ left: side === 'left' ? 'calc(var(--pad) * 0.56)' : 'calc(100% - var(--pad) * 0.44)', top: `calc(100% - var(--pad) * 0.42)` }} />)}
        </>
      )}
    </div>
  );
}
