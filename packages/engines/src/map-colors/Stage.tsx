import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { heard, showPace, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { boardOf, viewOf } from './board.ts';
import { BoardView, placeAt } from './BoardView.tsx';
import { isFinished, lasting, nearestSolution, nextStep, twins } from './colouring.ts';
import type { Point } from './geometry.ts';
import { planRoom } from './layout.ts';
import type { MapColorsConfig, MapColorsRound } from './logic.ts';
import './map-colors.css';
import { PAINTS } from './paints.ts';
import { Pots } from './Pots.tsx';
import { COLOUR_NAMES, S } from './strings.ts';
import { PaintBox } from './Toys.tsx';
import { useDigits } from './useDigits.ts';

/** More questions than these would say nothing new about a child. */
const QUESTIONS = 6;
/** Milliseconds for every place that the solution paints. */
const SHOW = 420;
/** Up to here a place is painted already, and pots say their names. */
const SMALL = 6;

export function Stage({ round, roundIndex, env, api }: StageProps<MapColorsConfig, MapColorsRound>) {
  const { t, n, lang } = useLocale();
  const [board] = useState(() => boardOf(round));
  const { neighbours } = board;
  const colours = board.paints.length;
  const isSmall = board.places <= SMALL;
  const stage = useRef<HTMLDivElement>(null);
  const picture = useRef<SVGSVGElement>(null);
  const { width, height } = useStageSize(stage);

  /* ---------- Painting ---------- */

  /** On a small board one place is painted from the beginning: it shows what this is about. */
  const [start] = useState(() => {
    const first = neighbours.reduce((most, others, i) => (others.length > neighbours[most]!.length ? i : most), 0);
    return { paints: neighbours.map((_, i) => Number(isSmall && i === first)), invites: isSmall ? neighbours[first]![0]! : first };
  });
  const [paints, setPaints] = useState(start.paints);
  /** Two fingers may paint before anything is drawn. */
  const now = useRef(paints);
  const [chosen, setChosen] = useState(isSmall ? 2 : 1);
  const [touch, setTouch] = useState<{ place: number; at: Point } | null>(null);
  /** How often a place was touched that had this colour already. Its sign hops then. */
  const [hops, setHops] = useState(() => neighbours.map(() => 0));
  /** Where the sea or the sky was touched. */
  const [ripple, setRipple] = useState<{ at: Point; count: number } | null>(null);
  const [isTouched, setIsTouched] = useState(false);
  /** The place that the first hint shows, and the colours that go well there. */
  const [hinted, setHinted] = useState<{ place: number; fits: number[] } | null>(null);
  const [isRight, setIsRight] = useState(false);
  const [isHeard, setIsHeard] = useState(false);
  const locked = env.paused || env.reveal || isRight;
  const questions = Math.min(QUESTIONS, board.places);

  const fill = (changes: [place: number, colour: number][]) => {
    now.current = now.current.map((before, i) => changes.find(([place]) => place === i)?.[1] ?? before);
    setPaints(now.current);
  };
  const ring = (colour: number, volume = 0.7) => api.note(PAINTS[board.paints[colour - 1]!].note, { instrument: board.form === 'map' ? 'marimba' : 'harp', seconds: 0.5, volume });

  /** `colour` 0 takes the paint away. */
  const paint = (place: number, colour: number, at: Point) => {
    // The finger of a friend may have painted the last place a moment ago.
    if (locked || isFinished(neighbours, now.current)) return;
    setIsTouched(true);
    setTouch({ place, at });
    if (now.current[place] === colour) {
      setHops((before) => before.map((count, i) => (i === place ? count + 1 : count)));
      return colour ? ring(colour, 0.4) : api.sfx('tap');
    }
    fill([[place, colour]]);
    if (place === hinted?.place) setHinted(null);
    if (colour === 0) return api.sfx('whoosh');
    const twin = neighbours[place]!.find((other) => now.current[other] === colour);
    if (twin !== undefined) {
      api.attempt({ question: `part-${(place % questions) + 1}`, correct: false, quiet: true });
      api.sfx('bump');
      api.announce(t(S.same, { a: n(place + 1), b: n(twin + 1) }));
    } else if (isFinished(neighbours, now.current)) finish();
    else ring(colour);
  };
  const splash = (at: Point) => {
    if (env.paused || env.reveal) return;
    api.sfx('tap');
    setRipple((before) => ({ at, count: (before?.count ?? 0) + 1 }));
  };
  const finish = () => {
    for (let i = questions; i >= 1; i--) api.attempt({ question: `part-${i}`, correct: true, quiet: i > 1 });
    setIsRight(true);
  };
  const choose = (colour: number) => {
    if (locked) return;
    setChosen(colour);
    api.sfx('pick');
    // The youngest learn the names of the colours on the way.
    if (isSmall && colour > 0 && colour !== chosen) void api.say(COLOUR_NAMES[board.paints[colour - 1]!]);
  };
  useDigits(colours, isSmall ? 1 : 0, choose);

  /* ---------- Help, and the end ---------- */

  const onHint = useEffectEvent(() => {
    const step = nextStep(neighbours, now.current, colours);
    if (!step || isRight || env.reveal) return;
    if (env.hint === 1) {
      api.announce(nameOfPlace(step.place));
      const fits = lasting(neighbours, now.current, step.place, colours);
      return setHinted({ place: step.place, fits: fits.length > 0 ? fits : [step.colour] });
    }
    setHinted(null);
    setTouch(null);
    fill([[step.place, step.colour], ...step.wipe.map((place): [number, number] => [place, 0])]);
    api.sparkle(picture.current?.querySelector(`[data-place="${step.place}"]`) ?? null);
    api.announce(nameOfPlace(step.place));
    if (isFinished(neighbours, now.current)) finish();
    else ring(step.colour);
  });
  useEffect(() => {
    if (env.hint > 0) onHint();
  }, [env.hint]);

  const solve = useEffectEvent(() => {
    const goal = nearestSolution(neighbours, now.current, colours)!;
    setHinted(null);
    setTouch(null);
    return goal.flatMap((colour, place): [number, number][] => (now.current[place] === colour ? [] : [[place, colour]]));
  });
  const show = useEffectEvent((steps: [number, number][]) => {
    fill(steps);
    if (!env.reducedMotion) ring(steps[0]![1], 0.45);
  });
  useEffect(() => {
    if (!env.reveal) return;
    const steps = solve();
    if (steps.length === 0) return;
    if (env.reducedMotion) return show(steps);
    const timer = setInterval(() => {
      const next = steps.shift();
      if (next) show([next]);
      if (steps.length === 0) clearInterval(timer);
    }, showPace(steps.length, SHOW / env.speed));
    return () => clearInterval(timer);
  }, [env.reveal, env.reducedMotion, env.speed]);

  const celebrate = useEffectEvent(async () => {
    api.sparkle(picture.current);
    await heard(undefined, env.speed);
    setIsHeard(true);
  });
  useEffect(() => {
    if (isRight) void celebrate();
  }, [isRight]);
  useEnding(isRight, isHeard, env, api);

  /* ---------- What there is to see ---------- */

  const room = useMemo(() => planRoom({ width, height, buttons: colours + (isSmall ? 0 : 1), scale: env.scale, isRtl: env.dir === 'rtl' }), [width, height, colours, isSmall, env.scale, env.dir]);
  const view = useMemo(() => viewOf(board, room.frame), [board, room]);
  const nameOfColour = (colour: number) => (colour ? t(COLOUR_NAMES[board.paints[colour - 1]!]) : t(S.sponge));
  const listed = (list: readonly number[]) => list.map((i) => n(i + 1)).join(lang === 'ar' ? '، ' : ', ');
  const nameOfPlace = (place: number) => {
    const colour = now.current[place]!;
    return t(board.form === 'map' ? S.region : S.lamp, { n: n(place + 1), colour: colour ? nameOfColour(colour) : t(S.empty), others: listed(neighbours[place]!) });
  };
  const invites = !isTouched && roundIndex === 0 && env.hint === 0 && !env.reveal ? start.invites : null;

  return (
    <div ref={stage} className="mc-stage" dir="ltr" style={{ '--z1-speed': env.speed } as CSSProperties} data-calm={env.reducedMotion || undefined}>
      <PaintBox />
      {width > 0 && (
        <>
          <BoardView
            ref={picture}
            {...{ board, view, room, paints, touch, hops, ripple, isDone: isRight }}
            size={{ width, height }}
            label={t(board.form === 'map' ? S.island : S.lamps)}
            trouble={env.reveal ? [] : twins(neighbours, paints)}
            glow={hinted?.place ?? invites}
            nameOf={nameOfPlace}
            onPaint={(place, at) => paint(place, chosen, at)}
            onMiss={splash}
          />
          <Pots
            room={room}
            label={t(S.colours)}
            paints={board.paints}
            hasSponge={!isSmall}
            chosen={chosen}
            fits={hinted?.fits ?? null}
            nameOf={nameOfColour}
            onChoose={choose}
            onDrop={(colour, x, y) => {
              const { left, top } = picture.current!.getBoundingClientRect();
              const at: Point = [x - left, y - top];
              const place = placeAt(view, at);
              if (place !== null) paint(place, colour, at);
            }}
            locked={locked}
          />
        </>
      )}
    </div>
  );
}
