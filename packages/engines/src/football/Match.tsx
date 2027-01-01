// One shot, from the first touch until the ball lies in the net.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { heard, useEnding, useGameLoop, useLater, CharacterView, STEP, type StageProps } from '@zero1/engine-sdk';
import { Img, svgUrl } from '@zero1/art';
import type { Expression } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { firstAim, snap } from './aiming.ts';
import type { Arranged } from './arrange.ts';
import { Ball, showPatches } from './Ball.tsx';
import { Net, Posts } from './Goal.tsx';
import { Band, DOTS, GAP, Ground, showAim } from './Ground.tsx';
import type { FootballConfig, FootballRound } from './logic.ts';
import { Invite } from './Invite.tsx';
import { swing, threads } from './net.ts';
import { frontArt, frameOf, trayArt } from './pitchArt.ts';
import { BALL, KEEPER, type Spot } from './pitch.ts';
import { heightOf, kick, step, worldOf, type Event } from './physics.ts';
import { ABOVE, RIM, toScreen, type Place } from './place.ts';
import { PATCHES, rollBy } from './rolling.ts';
import { book, shotsBefore } from './score.ts';
import { powerOf, wayOf, withoutLuck } from './shots.ts';
import { S } from './strings.ts';
import { Fans, layerOf, Score, standing, Toys } from './Toys.tsx';
import { SIDES } from './toyArt.ts';
import { useAiming, type Aiming } from './useAiming.ts';

/** After so many tries the dotted line comes by itself. */
const PATIENCE = 3;
/** Milliseconds from the sound of success to the cry of the friend. */
const CRY = 450;
const KEEPER_BOX = { width: 1.52, height: 1.9 };
type Mood = 'waiting' | 'watching' | 'goal' | 'caught' | 'missed';
const FACES: Record<Mood, Expression> = { waiting: 'idle', watching: 'surprised', goal: 'celebrating', caught: 'happy', missed: 'encouraging' };

type MatchProps = StageProps<FootballConfig, FootballRound> & Arranged & { place: Place; onSolved(): void };

export function Match({ config, round, roundIndex, env, api, place, pitch, good, onSolved }: MatchProps) {
  const { t, n } = useLocale();
  const { unit, tilt } = place;
  const forTwo = round.keeper === 'child';
  const [mood, setMood] = useState<Mood>('waiting');
  const [misses, setMisses] = useState(0);
  const [trail, setTrail] = useState<Spot[]>([]);
  const [isTouched, setTouched] = useState(false);
  const [before] = useState(() => shotsBefore(config, roundIndex));
  const [isOver, setOver] = useState(false);
  const [isSaid, setSaid] = useState(false);
  const { later } = useLater(env.held);
  const isSolved = mood === 'goal' || (forTwo && mood === 'caught');
  useEnding(isSolved, isOver && isSaid, env, api);

  const isOn = !env.paused && !env.reveal && !isSolved;
  const helps = env.hint + (misses >= PATIENCE ? misses - PATIENCE + 1 : 0);
  const point = useEffectEvent(() => void api.say(S.follow));
  const pointed = useRef(helps);
  useEffect(() => {
    if (helps > pointed.current) point();
    pointed.current = helps;
  }, [helps]);
  const [tip] = useState(() => ({ aim: good, way: wayOf(withoutLuck(pitch), good, Infinity, 0.45) }));

  /* ---------- The world, and what the screen shows of it ---------- */

  const world = useRef(worldOf(pitch));
  const steps = useRef<Spot[]>([]);
  const patches = useRef(PATCHES);
  /** The patches that the screen shows. A ball that lies still is not drawn again and again. */
  const drawn = useRef<typeof PATCHES | null>(null);
  const held = useRef<Aiming | null>(null);
  const isShot = useRef(true);
  const pull = useRef({ x: 0, far: 0, speed: 0 });
  const board = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const keeper = useRef<HTMLSpanElement>(null);
  const patchesRef = useRef<SVGGElement>(null);
  const net = useRef<SVGPathElement>(null);
  const marks = { aim: useRef<SVGGElement>(null), band: useRef<SVGGElement>(null), dots: useRef<SVGGElement>(null) };

  const draw = () => {
    const { x, y, keeper: kx } = world.current;
    const high = heightOf(world.current);
    const { current: aiming } = held;
    // A pulled ball gives way a little, like one that lies in a sling.
    const back = aiming ? Math.min(1, aiming.pull) * 0.22 : 0;
    const turn = ((aiming?.aim.angle ?? 0) * Math.PI) / 180;
    const at = toScreen(place, { x: x - Math.sin(turn) * back, y: y + Math.cos(turn) * back });
    ball.current!.style.transform = `translate(${at.x}px, ${at.y - high * unit}px)`;
    ball.current!.style.zIndex = String(layerOf(y));
    shadow.current!.style.transform = `translate(${at.x}px, ${at.y}px) scale(${1 - Math.min(0.5, high * 0.3)})`;
    keeper.current!.style.transform = `translateX(${(kx - pitch.keeper.home) * unit}px)`;
    if (drawn.current !== patches.current) showPatches(patchesRef.current!, patches.current, tilt);
    drawn.current = patches.current;
    if (pull.current.speed !== 0) net.current!.setAttribute('d', threads(pitch.goal.width, tilt, pull.current).net);
  };
  useLayoutEffect(() => {
    drawn.current = null;
    draw();
  });

  /* ---------- What happens on the way ---------- */

  const wobble = (index: number, force: number) => {
    const { vx } = world.current;
    const lean = Math.min(16, 4 + force * 1.4) * (Math.sign(vx) || 1);
    const toy = board.current!.querySelector(`[data-toy="${index}"] > :last-child`);
    if (!env.reducedMotion) toy?.animate([0, -lean, lean * 0.6, -lean * 0.3, 0].map((degrees) => ({ transform: `rotate(${degrees}deg)` })), { duration: 620 / env.speed, easing: 'ease-out' });
  };
  const again = (words: typeof S.caught, next: Mood) => {
    api.attempt({ question: 'goal', correct: false });
    api.announce(t(words));
    setMood(next);
    setMisses(misses + 1);
    setTrail(steps.current);
  };
  const well = (words: typeof S.caught, next: 'goal' | 'caught', target: Element | null) => {
    book(config, roundIndex, next);
    api.attempt({ question: 'goal', correct: true });
    api.announce(t(words));
    api.sparkle(target);
    later(() => void heard(api.say(words), env.speed).then(() => later(() => setSaid(true), 0)), CRY / env.speed);
    setMood(next);
    onSolved();
  };
  const happen = (event: Event) => {
    const loud = 'force' in event ? Math.min(1, 0.25 + event.force / 14) : 1;
    switch (event.kind) {
      case 'board':
        return api.note(50, { instrument: 'handdrum', volume: loud * 0.7 });
      case 'post':
        return api.note(76, { instrument: 'vibes', volume: loud * 0.7 });
      case 'thing':
        api.note(pitch.things[event.index].kind === 'cone' ? 67 : 60, { instrument: pitch.things[event.index].kind === 'cone' ? 'tok' : 'marimba', volume: loud });
        return wobble(event.index, event.force);
      case 'net':
        // Without a sound of its own: the goal is being cheered already.
        pull.current = { x: world.current.x - pitch.goal.x + pitch.goal.width / 2, far: pull.current.far, speed: env.reducedMotion ? 0 : Math.min(16, 3 + event.force * 1.1) };
        return;
      case 'goal':
        return well(S.goal, 'goal', net.current);
      case 'caught':
        return forTwo ? well(S.caught, 'caught', keeper.current) : again(S.caught, 'caught');
      case 'out':
        // A ball that was only sent for a walk is no missed shot.
        return isShot.current ? again(S.missed, 'missed') : setMood('waiting');
      case 'ready':
        return setMood('waiting');
      case 'over':
        return setOver(true);
    }
  };
  const keys = useRef<-1 | 0 | 1>(0);

  useGameLoop({
    runs: !env.paused && !env.reveal,
    speed: env.speed,
    step() {
      const before = world.current;
      if (keys.current) before.wish = before.keeper + keys.current;
      const now = step(pitch, before, env.reducedMotion);
      world.current = now;
      if (now.phase !== 'ready' && now.phase !== 'caught') patches.current = rollBy(patches.current, now.x - before.x, now.y - before.y, BALL);
      const last = steps.current.at(-1);
      if (now.phase === 'rolling' && steps.current.length < 60 && (!last || Math.hypot(now.x - last.x, now.y - last.y) > 0.42)) steps.current.push({ x: now.x, y: now.y });
      if (pull.current.speed !== 0 || pull.current.far !== 0) swing(pull.current, STEP);
      if (now.event) happen(now.event);
    },
    draw,
  });

  /* ---------- What children do ---------- */

  const aimAt = (aiming: Aiming | null) => {
    const before = held.current;
    held.current = aiming;
    const line = config.levels[env.difficulty].line;
    const way = aiming && line > 0 ? wayOf(pitch, aiming.aim, Math.min(line, DOTS * GAP), GAP) : [];
    showAim({ aim: marks.aim.current!, band: marks.band.current!, dots: marks.dots.current! }, pitch, aiming, way);
    if (!aiming) return;
    setTouched(true);
    const [power, old] = [powerOf(pitch, aiming.aim.speed), before ? powerOf(pitch, before.aim.speed) : -1];
    if (Math.floor(power * 8) !== Math.floor(old * 8)) api.note(60 + Math.floor(power * 8) * 2, { instrument: 'kalimba', seconds: 0.12, volume: 0.35 });
    if (aiming.by === 'keys') {
      const side = Math.round(aiming.aim.angle);
      api.announce(t(side === 0 ? S.straight : side < 0 ? S.left : S.right, { degrees: n(Math.abs(side)), power: n(Math.round(power * 10)) }));
    }
  };
  const ripple = useRef<HTMLSpanElement>(null);
  const aiming = useAiming(board, {
    place, pitch, isOn, forTwo,
    improve: (aim, by) => (helps > 1 ? snap(pitch, aim, good, by === 'keys' ? 3 : 10) : aim),
    onBegin() {
      const { phase } = world.current;
      if (phase === 'rolling' || phase === 'net' || (forTwo && phase === 'caught')) return false;
      if (phase !== 'ready') {
        world.current = { ...worldOf(pitch, world.current.walked), keeper: world.current.keeper };
        setMood('waiting');
      }
      return true;
    },
    onAim: aimAt,
    onShoot(aim) {
      setTouched(true);
      steps.current = [];
      isShot.current = Math.abs(aim.angle) < 90;
      const power = powerOf(pitch, aim.speed);
      world.current = kick(pitch, world.current, aim);
      api.note(43 + power * 5, { instrument: 'handdrum', volume: 0.6 + power * 0.4 });
      if (power > 0.6) api.sfx('whoosh');
      setMood('watching');
    },
    onKeeper(wish) {
      setTouched(true);
      if ('go' in wish) {
        keys.current = wish.go;
        if (!wish.go) world.current.wish = world.current.keeper;
      } else world.current.wish = wish.x;
    },
    onTouch({ x, y }) {
      const element = ripple.current!;
      Object.assign(element.style, { left: `${x}px`, top: `${y}px` });
      element.animate([{ opacity: 0.8, transform: 'scale(0.3)' }, { opacity: 0, transform: `scale(${env.reducedMotion ? 0.3 : 1})` }], { duration: 480 / env.speed, easing: 'ease-out' });
      const { x: bx, y: by } = toScreen(place, pitch.ball);
      if (Math.hypot(x - bx, y - by) > unit * 0.8) return;
      api.sfx('tap');
      if (!env.reducedMotion) ball.current!.firstElementChild!.animate([{ transform: 'none' }, { transform: 'translateY(-28%) scale(0.96, 1.05)' }, { transform: 'scale(1.06, 0.93)' }, { transform: 'none' }], { duration: 360 / env.speed, easing: 'ease-out' });
    },
  });

  const { width, height } = frameOf(place);
  const box = { left: place.left - RIM * unit, top: place.top - ABOVE * unit, width: width * unit, height: height * unit };
  const shots = isSolved ? [...before, mood] : before;
  const mascot = { width: KEEPER_BOX.width * unit, height: KEEPER_BOX.height * unit };
  return (
    <div
      ref={board}
      className="fb-board"
      dir="ltr"
      role="application"
      tabIndex={0}
      aria-label={forTwo ? `${t(S.pitch)} ${t(S.keys)}` : t(S.pitch)}
      style={{ '--unit': `${unit}px`, '--tilt': tilt, '--fast': 1 / env.speed } as CSSProperties}
      data-calm={env.reducedMotion || undefined}
      {...aiming}
    >
      {forTwo ? <Score place={place} pitch={pitch} goals={shots.filter((shot) => shot === 'goal').length} saves={shots.filter((shot) => shot === 'caught').length} /> : <Fans place={place} pitch={pitch} cheer={mood === 'goal'} />}
      <span className="fb-bed" style={{ ...box, top: place.top - RIM * tilt * unit, height: height * unit - (ABOVE - RIM * tilt) * unit }} />
      <Img src={svgUrl(trayArt(place, pitch.goal.width))} alt="" className="fb-art" style={box} />
      <Net place={place} pitch={pitch} threadsRef={net} />
      <span style={{ position: 'absolute', left: place.left, top: place.top, zIndex: 100 }}>
        <Ground place={place} pitch={pitch} marks={marks} trail={trail} tip={helps > 0 && !isSolved ? tip : null} />
      </span>
      <Posts place={place} pitch={pitch} />
      <span ref={keeper} className="fb-keeper" style={standing(place, { x: pitch.keeper.home, y: KEEPER.y }, KEEPER_BOX)}>
        <i className="fb-shadow" />
        <CharacterView id={env.friend} expression={forTwo && mood === 'caught' ? 'celebrating' : FACES[mood]} look={[pitch.ball.x > pitch.keeper.home ? 0.6 : -0.6, 0.8]} still={env.reducedMotion} style={mascot} />
        {forTwo && !isSolved && (
          <>
            <i className="fb-side" data-side="left">
              <Img src={svgUrl(SIDES.left)} alt="" />
            </i>
            <i className="fb-side" data-side="right">
              <Img src={svgUrl(SIDES.right)} alt="" />
            </i>
          </>
        )}
      </span>
      <Toys place={place} pitch={pitch} />
      <span ref={shadow} className="fb-ball-shadow" />
      <span ref={ball} className="fb-ball">
        <span>
          <Ball patches={patchesRef} />
        </span>
      </span>
      <Img src={svgUrl(frontArt(place))} alt="" className="fb-art fb-front" style={box} />
      <span style={{ position: 'absolute', left: place.left, top: place.top, zIndex: 410 }}>
        <Band place={place} pitch={pitch} band={marks.band} />
      </span>
      {/* In the first round, whoever does what the hand does scores. Later it only reminds of how to pull. */}
      {!isTouched && isOn && <Invite place={place} pitch={pitch} angle={roundIndex > 0 && helps === 0 ? firstAim(pitch).angle : good.angle} later={roundIndex > 0} calm={env.reducedMotion} />}
      <span ref={ripple} className="fb-ripple" />
    </div>
  );
}
