// One car park while somebody plays with it: every move, the way back, help and the shown solution.
import { useEffect, useMemo, useRef, useState } from 'react';
import { showPace, type StageEnv } from '@zero1/engine-sdk';
import { isOut, moved, wayOut, type Jam, type Move, type Places } from './jam.ts';

interface Position {
  places: Places;
  /** The moves that count. A vehicle that goes on or comes back makes one move, not two. */
  way: { vehicle: number; from: number; to: number }[];
}

export function after({ places, way }: Position, move: Move): Position {
  const last = way.at(-1);
  const isSame = last?.vehicle === move.vehicle;
  const from = isSame ? last.from : places[move.vehicle];
  const before = isSame ? way.slice(0, -1) : way;
  return { places: moved(places, move), way: from === move.to ? before : [...before, { ...move, from }] };
}

/** The second hint leads for so many moves, and then the child goes on alone. */
const LED = 4;
/** Milliseconds for a move of the shown solution, and the shortest time in which places can change in calm mode. */
const SHOWN = 800;
const CALM = 450;

export type Help = { move: Move; isExact: boolean } | null;

/** `isFirst`: nobody has played before, so the first move is shown without asking. */
export function useJam(jam: Jam, env: StageEnv, isFirst: boolean) {
  const [past, setPast] = useState<Position[]>([]);
  const [now, setNow] = useState<Position>({ places: jam.start, way: [] });
  /** Moves for which the hint still helps. */
  const [led, setLed] = useState(0);
  const [seenHint, setSeenHint] = useState(0);
  if (env.hint !== seenHint) {
    setSeenHint(env.hint);
    setLed(env.hint > 1 ? LED : 1);
  }
  const { reveal, reducedMotion, speed } = env;
  const isSolved = isOut(now.places);
  const isLed = !reveal && !isSolved && led > 0;
  const isInvited = isFirst && past.length === 0 && !reveal;
  const wanted = isLed || isInvited || reveal;
  const way = useMemo(() => (wanted ? wayOut(jam, now.places) : []), [wanted, jam, now.places]);

  const [shown, setShown] = useState(0);
  // One step more than there are, because the taxi has to drive off in time as well.
  const pace = showPace(way.length + 1, SHOWN / speed);
  const began = useRef(0);
  useEffect(() => {
    if (!reveal || shown >= way.length) return;
    const time = performance.now();
    // A slow computer must not be late in the end, so every move has its time from the beginning on.
    if (shown === 0) began.current = time;
    // A long way would flicker in calm mode, so only its end is shown: the taxi at the open gate.
    const timer = setTimeout(() => setShown(reducedMotion && pace < CALM ? way.length : shown + 1), began.current + Math.max(pace, 500) + shown * pace - time);
    return () => clearTimeout(timer);
  }, [reveal, shown, way, pace, reducedMotion]);
  const places = reveal ? way.slice(0, shown).reduce(moved, now.places) : now.places;

  return {
    places,
    moves: now.way.length,
    isSolved,
    hasMoved: past.length > 0,
    /** Milliseconds a vehicle may take while the solution is shown. */
    pace: reveal ? pace * 0.8 : null,
    help: ((isLed || isInvited) && way[0] ? { move: way[0], isExact: isInvited || env.hint > 1 } : null) as Help,
    play(move: Move) {
      const next = after(now, move);
      setPast([...past, now]);
      setNow(next);
      setLed(Math.max(0, led - 1));
      return next;
    },
    back() {
      const before = past.at(-1);
      if (!before) return;
      setPast(past.slice(0, -1));
      setNow(before);
    },
    /** This can be taken back, too: a slip of the finger must not cost all the work. */
    restart() {
      if (now.way.length === 0) return;
      setPast([...past, now]);
      setNow({ places: jam.start, way: [] });
    },
  };
}
export type Play = ReturnType<typeof useJam>;
