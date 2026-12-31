import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Drawing, draw } from '@zero1/art';
import { Caption, heard, useEnding, useMarks, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Bead } from './Bead.tsx';
import { Cord } from './Cord.tsx';
import './dots.css';
import { dotAt, lettersOn, neighbour, noteOf, passes, planBoard, questionOf } from './layout.ts';
import { LIST } from './list.ts';
import { ALPHABETS, type DotsConfig, type DotsRound } from './logic.ts';
import { curvePath, curvesOf, outlineOf, readDots } from './outline.ts';
import { PICTURES } from './pictures/index.ts';
import { drawScene } from './scenes.ts';
import { letterName, S } from './strings.ts';
import { useTyping } from './useKeys.ts';
import { useStrokes, type Spot } from './useStrokes.ts';

/** Milliseconds: the line closes, and then the lights go on. */
const CLOSING = 520;
/** Whoever joined so many dots wants to look at the picture. */
const LOOKING = 2600;
/** The solution joins its dots in this time. */
const SHOWING = 2400;
/** A number that is still being said may keep the next one waiting, but not for long. */
const PATIENCE = 2500;
/** After so many wrong dots, the area of the right one lights up. */
const MANY = 3;
const ARROWS: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };

export function Stage({ round, env, api }: StageProps<DotsConfig, DotsRound>) {
  const { mode, labels, step } = round;
  const { t, n, spoken } = useLocale();
  const picture = PICTURES[round.picture];
  const { name } = LIST[round.picture];
  const { drawing, curves } = useMemo(() => {
    const dots = readDots(picture.dots);
    return { curves: curvesOf(dots), drawing: draw(`dots-${round.picture}`, (a) => picture.draw(a, outlineOf(dots)), picture.width, picture.height) };
  }, [picture, round.picture]);
  const count = curves.length;

  const board = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const hopping = useRef<HTMLDivElement>(null);
  const rubber = useRef<SVGLineElement>(null);
  const puff = useRef<HTMLElement>(null);
  const beads = useRef<(HTMLButtonElement | null)[]>([]);
  const { width, height } = useStageSize(board);
  const plan = useMemo(() => (width > 0 ? planBoard({ width, height, scale: env.scale }, picture, step !== null) : null), [width, height, env.scale, picture, step]);

  /** How many dots are joined. Fingers can be faster than the screen, so the truth lies in the ref. */
  const at = useRef(0);
  const [joined, setJoined] = useState(0);
  const [isShown, setShown] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const [focused, setFocused] = useState<number | null>(null);
  const marks = useMarks(env.speed);
  const isClosed = joined === count;
  const isActive = !env.paused && !env.reveal && !isClosed;

  /** The first hint is for the dot whose turn it was. The second one leads through the rest of the picture. */
  const [asked, setAsked] = useState({ hint: env.hint, at: 0 });
  if (asked.hint !== env.hint) setAsked({ hint: env.hint, at: joined });
  const isLed = !env.reveal && !isClosed && env.hint >= (mode === 'next' ? 1 : 2);
  /** Whoever asks before the first dot, which glows anyway, means the second one as well. */
  const isAsked = asked.hint === 1 && (asked.at === joined || (asked.at === 0 && joined === 1));
  /** The same light comes by itself after a few wrong dots, so that nobody is stuck. */
  const [missed, setMissed] = useState(0);
  const isNear = !env.reveal && !isClosed && !isLed && mode !== 'next' && (isAsked || missed >= MANY);
  const isGlowing = (dot: number) => dot === joined && !env.reveal && (mode === 'next' || dot === 0 || isLed);

  /* ---------- Words ---------- */

  const written = labels.map((label) => (typeof label === 'number' ? n(label) : label));
  const nameOf = (dot: number) => written[dot] ?? t(S.dot);
  const voice = useRef<{ isBusy: boolean; next: string | null }>({ isBusy: false, next: null });
  /** Says where the line has arrived. Whoever draws quickly hears only some of the dots, but whole words. */
  const tell = async (words: string) => {
    if (voice.current.isBusy) {
      voice.current.next = words;
      return;
    }
    voice.current = { isBusy: true, next: null };
    await Promise.race([api.say(words), new Promise((done) => setTimeout(done, PATIENCE))]);
    const { next } = voice.current;
    voice.current = { isBusy: false, next: null };
    if (next !== null) void tell(next);
  };

  /* ---------- Joining ---------- */

  const join = () => {
    const dot = at.current;
    at.current += 1;
    setJoined(at.current);
    setMissed(0);
    api.note(noteOf(dot, count), { instrument: 'harp', seconds: 0.5 });
    if (env.reveal) return;
    const label = labels[dot];
    if (label !== undefined && at.current < count) void tell(typeof label === 'number' ? n(label) : letterName(label, ALPHABETS[env.lang], env.lang));
    api.announce(t(S.joined, { dot: nameOf(dot) }));
    if (at.current === count || questionOf(at.current, count) !== questionOf(dot, count)) api.attempt({ question: `part-${questionOf(dot, count) + 1}`, correct: true });
  };
  const bounce = (element: HTMLElement | null, high: number) => {
    if (!env.reducedMotion) element?.animate([{ transform: 'none' }, { transform: `scale(${high})` }, { transform: 'none' }], { duration: 380 / env.speed, easing: 'ease-in-out' });
  };
  const refuse = (dot: number) => {
    api.announce(t(S.later, { dot: nameOf(dot) }));
    // Where nothing has to be known, a touch beside the light is only curiosity.
    if (mode === 'next') {
      api.note(noteOf(dot, count), { instrument: 'marimba', seconds: 0.2, volume: 0.5 });
      bounce(beads.current[dot], 1.35);
      bounce(beads.current[at.current], 1.2);
      return;
    }
    marks.flash(`${dot}`, 'retry');
    setMissed((times) => times + 1);
    api.attempt({ question: `part-${questionOf(at.current, count) + 1}`, correct: false });
  };
  const choose = (dot: number) => {
    if (!isActive || at.current === count) return;
    if (dot === at.current) join();
    else if (dot > at.current) refuse(dot);
    // What is joined already still sounds.
    else api.note(noteOf(dot, count), { instrument: 'harp', seconds: 0.4, volume: 0.6 });
  };

  /** The line that hangs on the finger. */
  const pull = (to: Spot | null) => {
    const from = plan?.dots[at.current - 1];
    const line = rubber.current;
    if (!line) return;
    line.style.visibility = to && from && at.current < count ? 'visible' : '';
    if (!to || !from) return;
    for (const [key, value] of Object.entries({ x1: from.x, y1: from.y, x2: to.x, y2: to.y })) line.setAttribute(key, `${value}`);
  };
  const strokes = useStrokes({
    isActive: isActive && plan !== null,
    find: ({ x, y }) => dotAt(plan!.dots, plan!.reach, x, y),
    onTouch: (dot, { x, y }) => {
      if (dot !== null) return choose(dot);
      api.sfx('tap');
      if (env.reducedMotion) return;
      puff.current?.animate([{ transform: `translate(${x}px, ${y}px) scale(0.3)`, opacity: 0.9 }, { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 0 }], { duration: 420 / env.speed, easing: 'ease-out' });
    },
    onDraw: (from, to) => {
      while (at.current < count && passes(from, to, plan!.dots[at.current]) <= plan!.grab) join();
      pull(to);
    },
    onEnd: (dot) => {
      pull(null);
      if (dot !== null && dot > at.current) refuse(dot);
    },
  });

  /* ---------- Keys ---------- */

  const reachable = focused !== null && (focused >= joined - 1 || isClosed) ? focused : mode === 'next' || joined === 0 ? Math.min(joined, count - 1) : joined - 1;
  const press = (dot: number) => {
    choose(dot);
    // Without numbers, the next light is easy to see but hard to reach with arrows.
    if (mode === 'next' && at.current < count) beads.current[at.current]?.focus();
  };
  const walk = (event: KeyboardEvent) => {
    const way = ARROWS[event.key];
    if (!way || !plan || !isActive) return;
    event.preventDefault();
    const isFree = (dot: number) => dot >= at.current;
    beads.current[neighbour(plan.dots, reachable, way, isFree)]?.focus();
  };
  useTyping({ isActive, labels, next: joined, onChoose: choose });

  /* ---------- The end ---------- */

  // Whoever leaves in the middle of a number does not hear the next one somewhere else.
  useEffect(() => {
    voice.current = { isBusy: false, next: null };
    return () => {
      voice.current = { isBusy: true, next: null };
    };
  }, []);

  /** The finished picture likes to be touched. */
  const greet = () => {
    if (!isShown || env.paused) return;
    api.note(72, { instrument: 'marimba', seconds: 0.3 });
    if (env.reducedMotion) return;
    hopping.current?.animate([{ transform: 'none' }, { transform: 'scale(1.05, 0.94)' }, { transform: 'translateY(-5%) scale(0.98, 1.03)' }, { transform: 'scale(1.02, 0.98)' }, { transform: 'none' }], { duration: 560 / env.speed, easing: 'ease-in-out' });
  };

  useEffect(() => {
    if (!isClosed) return;
    const timer = setTimeout(() => setShown(true), CLOSING / env.speed);
    return () => clearTimeout(timer);
  }, [isClosed, env.speed]);

  const appear = useEffectEvent(() => {
    const chord = [60, 64, 67, 72].map((pitch, i) => setTimeout(() => api.note(pitch, { instrument: 'harp', seconds: 0.9, volume: 0.8 }), (i * 80) / env.speed));
    voice.current = { isBusy: true, next: null };
    api.announce(t(S.appeared, { name: t(name) }));
    if (env.reveal) return () => chord.forEach(clearTimeout);
    api.sparkle(figure.current);
    const looking = new Promise((done) => setTimeout(done, LOOKING / env.speed));
    void heard(Promise.all([api.say(spoken(name)), looking]), env.speed).then(() => setHeard(true));
    return () => chord.forEach(clearTimeout);
  });
  useEffect(() => (isShown ? appear() : undefined), [isShown]);
  useEnding(isClosed, isHeard, env, api);

  const solve = useEffectEvent(() => {
    pull(null);
    const left = count - at.current;
    const pace = Math.min(240 / env.speed, SHOWING / left);
    const timers = Array.from({ length: left }, (_, i) => setTimeout(join, 300 + i * pace));
    return () => timers.forEach(clearTimeout);
  });
  useEffect(() => (env.reveal ? solve() : undefined), [env.reveal]);

  /* ---------- What is seen ---------- */

  const look = useMemo(() => {
    if (!plan) return null;
    // The word below needs room.
    const bottom = plan.y + picture.height * plan.zoom;
    const shown = Math.min(1, (height - 62) / bottom);
    const ground = (plan.y + (picture.foot ?? picture.height) * plan.zoom) * shown;
    return { shown, scene: drawScene(picture.scene, { width, height, ground }) };
  }, [plan, picture, width, height]);

  return (
    <div className="dt-stage" dir="ltr" style={{ '--speed': env.speed } as CSSProperties}>
      <div
        ref={board}
        className="dt-board"
        role="group"
        aria-label={t(S.board, { count: n(count) })}
        data-shown={isShown || undefined}
        data-calm={env.reducedMotion || undefined}
        style={plan && look ? ({ '--size': `${plan.size}px`, '--letters': `${lettersOn(plan.size, written)}px`, '--shown': look.shown } as CSSProperties) : undefined}
        onKeyDown={walk}
        onPointerDownCapture={greet}
        {...strokes}
      >
        <i className="dt-far" />
        {plan && look && (
          <>
            <Drawing svg={look.scene.back} className="dt-scene" />
            {step !== null && (
              <span className="dt-sign" role="img" aria-label={step < 0 ? t(S.backwards) : t(S.steps, { step: n(step) })} style={{ left: plan.sign.x, top: plan.sign.y, transform: `translate(-50%, -50%) scale(${plan.sign.grow})` }}>
                {step < 0 ? '−' : '+'}
                {n(Math.abs(step))}
              </span>
            )}
            {isNear && <Area dot={plan.dots[joined]} turn={joined} size={Math.min(width, height) * 0.5} />}
            <div className="dt-figure" ref={figure}>
              <svg className="dt-lines" width={width} height={height} aria-hidden="true">
                <g transform={`translate(${plan.x} ${plan.y}) scale(${plan.zoom})`}>
                  {isLed && joined > 0 && <path className="dt-trail" d={curvePath(curves[joined - 1])} pathLength={7} strokeWidth={(plan.cord * 0.7) / plan.zoom} />}
                  {curves.slice(0, isClosed ? count : Math.max(0, joined - 1)).map((curve, i) => (
                    <Cord key={i} curve={curve} width={plan.cord / plan.zoom} />
                  ))}
                </g>
                <line ref={rubber} className="dt-rubber" strokeWidth={plan.cord * 0.7} />
              </svg>
              <div ref={hopping} className="dt-hop" style={{ '--foot': `${plan.y + (picture.foot ?? picture.height) * plan.zoom}px` } as CSSProperties}>
                <Drawing svg={drawing} className="dt-picture" style={{ position: 'absolute', left: plan.x, top: plan.y, width: picture.width * plan.zoom, height: picture.height * plan.zoom }} />
              </div>
            </div>
            {plan.dots.map(({ x, y }, dot) => (
              <Bead
                key={dot}
                ref={(bead) => {
                  beads.current[dot] = bead;
                }}
                x={x}
                y={y}
                text={written[dot] ?? ''}
                label={isGlowing(dot) ? t(S.glowing, { dot: nameOf(dot) }) : dot < joined ? t(S.joined, { dot: nameOf(dot) }) : nameOf(dot)}
                place={dot >= joined ? 'open' : dot === joined - 1 && !isClosed ? 'last' : 'joined'}
                state={marks.of(`${dot}`)}
                glowing={isGlowing(dot)}
                reachable={dot === reachable && !isClosed}
                onChoose={() => press(dot)}
                onFocus={() => setFocused(dot)}
              />
            ))}
            <i ref={puff} className="dt-puff" />
            {look.scene.front && <Drawing svg={look.scene.front} className="dt-front" />}
            {isShown && (
              <Caption size="lg" className="dt-name">
                {t(name)}
              </Caption>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Somewhere in this light lies the right dot, but never in its middle. */
function Area({ dot, turn, size }: { dot: Spot; turn: number; size: number }) {
  const [x, y] = [dot.x + Math.cos(turn * 2.4) * size * 0.2, dot.y + Math.sin(turn * 2.4) * size * 0.2];
  return <i className="dt-area" style={{ left: x, top: y, width: size, height: size }} />;
}
