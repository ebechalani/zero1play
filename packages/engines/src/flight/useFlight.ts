// Lets the world of `world.ts` run on the screen: the clock, the drawing, and what is told to the player.
import { useEffect, useEffectEvent, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { Expression } from '@zero1/core';
import { heard, showPace, STEP, useEnding, useGameLoop, useShownSteps, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ARABIC_NAMES } from './alphabet.ts';
import type { SkyPlan, Spot } from './layout.ts';
import type { FlightRound, Sign } from './logic.ts';
import { S } from './strings.ts';
import { choose, createWorld, isDone, launch, step, type Cloud } from './world.ts';

/** Clouds of the wave before: the right one bursts into puffs, the others fade away. */
export interface Gone {
  wave: number;
  clouds: Cloud[];
  burst: number | null;
}

/** The tune climbs from flag to flag. */
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
/** Milliseconds for one sign when the answer is shown. */
const ONE_SIGN = 1050;
/** Seconds that the plane needs for one of them. */
const FLIGHT = 0.8;
/** The voice names so many letters or syllables of the answer, and then there is no time left. */
const TELLING = 34;

export function useFlight(round: FlightRound, sky: SkyPlan, env: StageEnv, api: StageApi) {
  const { spoken, t, n } = useLocale();
  const [world] = useState(() => createWorld(round, sky, env.reducedMotion));
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const [gone, setGone] = useState<Gone | null>(null);
  const [from, setFrom] = useState<Spot | null>(null);
  const [mood, setMood] = useState<Expression>('idle');
  const [isHeard, setIsHeard] = useState(false);
  const [pace, setPace] = useState(1);
  /** The sign for which somebody asked for help. */
  const [askedFor, setAskedFor] = useState(-1);
  const craft = useRef<HTMLDivElement>(null);
  const clouds = useRef(new Map<number, HTMLElement>());
  const isOver = isDone(world);
  const isPlaying = !env.paused && !env.reveal && !isOver;
  /** How much the child had collected when the answer was asked for. */
  const answerFrom = useRef<number | null>(null);
  if (!env.reveal) answerFrom.current = null;
  else answerFrom.current ??= world.next;
  const open = round.signs.length - (answerFrom.current ?? 0);
  /** One step more than there are signs: with the last one everything is there, also when the plane is late. */
  const steps = open + 1;
  const shown = useShownSteps(steps, ONE_SIGN, env);

  const nameOf = (sign: Sign) => (typeof sign === 'number' ? String(sign) : (ARABIC_NAMES[sign] ?? sign.toUpperCase()));
  const write = (sign: Sign) => (typeof sign === 'number' ? n(sign) : sign);

  const calming = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(calming.current), []);
  const feel = (expression: Expression) => {
    clearTimeout(calming.current);
    setMood(expression);
    calming.current = setTimeout(() => setMood('idle'), 1200);
  };

  function draw() {
    const { plane } = world;
    if (craft.current) {
      const fastest = Math.max(sky.width, sky.height);
      const tilt = Math.max(-1, Math.min(1, plane.vy / fastest)) * (round.craft === 'plane' ? 26 : 0) + Math.max(-1, Math.min(1, plane.vx / fastest)) * (round.craft === 'plane' ? 4 : 11);
      craft.current.style.transform = `translate(${plane.x - sky.nose.x * sky.craft.width}px, ${plane.y - sky.nose.y * sky.craft.height}px) rotate(${env.reducedMotion ? 0 : tilt}deg)`;
    }
    for (const { id, x, y } of world.clouds) {
      const element = clouds.current.get(id);
      if (element) element.style.transform = `translate(${x - sky.cloud.width / 2}px, ${y - sky.cloud.height / 2}px)`;
    }
  }

  function arrive(cloud: Cloud, place: number) {
    setFrom({ x: cloud.x, y: cloud.y });
    if (env.reveal) return;
    // The tune of the flags is the sound for it. Two at once would spoil it.
    api.attempt({ question: `flag-${place}`, correct: true, quiet: true });
    api.note(SCALE[place % SCALE.length], { instrument: 'xylophone', volume: 0.6 });
    const name = nameOf(cloud.sign);
    if (isDone(world)) {
      setMood('celebrating');
      clearTimeout(calming.current);
      void heard(api.say(name), env.speed).then(() => setIsHeard(true));
      return;
    }
    feel('happy');
    void api.say(name);
    api.announce(t(S.found, { sign: write(cloud.sign) }));
  }

  useGameLoop({
    runs: !isOver && !env.held && (env.reveal || !env.paused),
    speed: env.speed * pace,
    step() {
      if (env.reveal && !env.reducedMotion && world.chosen === null && world.age > 0.15) choose(world, world.clouds.find(({ isRight }) => isRight)?.id ?? 0);
      const { next, wave, clouds } = world;
      const happening = step(world, STEP);
      if (!happening) return;
      if (happening.type === 'bumped') {
        feel('surprised');
        api.attempt({ question: `flag-${next}`, correct: false });
      } else {
        setGone({ wave, clouds, burst: happening.type === 'arrived' ? happening.cloud.id : null });
        if (happening.type === 'arrived') arrive(happening.cloud, next);
      }
      refresh();
    },
    draw,
  });
  // New clouds are in their places before anybody sees them.
  useLayoutEffect(draw);

  const resize = useEffectEvent(() => {
    if (world.sky === sky) return;
    world.sky = sky;
    world.plane = { ...sky.home, vx: 0, vy: 0 };
    world.aim = { ...sky.home };
    launch(world);
    setGone(null);
    refresh();
  });
  useLayoutEffect(() => resize(), [sky]);

  const showAnswer = useEffectEvent(() => {
    if (open === 0) return;
    world.isStill = true;
    world.keys = { x: 0, y: 0 };
    launch(world);
    setPace(Math.max(1, (FLIGHT * 1000) / showPace(steps, ONE_SIGN / env.speed) / env.speed));
    refresh();
    let letters = 0;
    const names = round.signs.slice(world.next).map((sign) => ({ name: nameOf(sign), length: typeof sign === 'number' ? 5 * String(sign).length : Math.max(3, String(sign).length) }));
    void api.say(names.filter(({ length }) => (letters += length + 2) <= TELLING).map(({ name }) => name).join(', '));
  });
  useEffect(() => {
    if (env.reveal) showAnswer();
  }, [env.reveal]);

  /** The flags fill in time also where the plane does not come along: in calm mode, where it stays, and on a slow computer. */
  const keepUp = useEffectEvent(() => {
    const due = Math.min(round.signs.length, (answerFrom.current ?? 0) + shown - (env.reducedMotion ? 0 : 1));
    if (world.next >= due) return;
    world.next = due;
    setFrom(null);
    launch(world);
    refresh();
  });
  useEffect(() => {
    if (shown > 0) keepUp();
  }, [shown]);

  const nameNext = useEffectEvent(() => {
    setAskedFor(world.next);
    if (!isDone(world)) void api.say(spoken(S.now, { sign: nameOf(round.signs[world.next]) }));
  });
  useEffect(() => {
    if (env.hint > 0) nameNext();
  }, [env.hint]);

  /** Somebody tapped the plane: it turns a somersault. */
  const showOff = () => {
    feel('happy');
    api.sfx('turn');
    if (env.reducedMotion) return;
    const turn = round.craft === 'plane' ? [{ transform: 'none' }, { transform: 'rotate(-360deg)' }] : [{ transform: 'none' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }, { transform: 'none' }];
    craft.current?.firstElementChild?.animate(turn, { duration: 700 / env.speed, easing: 'ease-in-out' });
  };

  useEnding(isOver, isHeard, env, api);

  return {
    world, gone, from, mood, isOver, isPlaying, write, craft, askedFor, showOff,
    cloudRef: (id: number) => (element: HTMLElement | null) => void (element ? clouds.current.set(id, element) : clouds.current.delete(id)),
  };
}
