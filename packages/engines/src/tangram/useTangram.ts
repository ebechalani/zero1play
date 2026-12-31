import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import type { Point, Pose } from './geometry.ts';
import { covers, type Puzzle } from './puzzle.ts';
import { S } from './strings.ts';
import { advise, deal, flipped, follow, isFull, isPossible, layDown, meantPlace, partOf, put, settle, snap, turned, type Advice, type Table } from './table.ts';

/** How near a piece has to be, in sides of the small square: dropped by hand, sent there by a tap or by keys, and after a turn. */
const REACH = { drop: 0.55, send: 0.85, turn: 0.35 } as const;
/** Each piece that finds its place plays the next note of a melody that climbs. */
const MELODY = [60, 62, 64, 67, 69, 72, 76, 79];
/** Milliseconds between two looks at where a dragged piece would go, so slow computers can keep up. */
const LOOK = 40;

const isSameSpot = (one: Pose, other: Pose) => Math.hypot(one.x - other.x, one.y - other.y) < 0.001 && one.turn === other.turn && one.flip === other.flip;

interface Options {
  puzzle: Puzzle;
  env: StageEnv;
  api: StageApi;
}

/** Everything that happens on the table, whether by finger, mouse, keys or help. */
export function useTangram({ puzzle, env, api }: Options) {
  const { t, n } = useLocale();
  const { isFree } = puzzle;
  const [table, setTable] = useState(() => deal(puzzle));
  /** The newest table at once: two children can let go of two pieces at the same moment. */
  const live = useRef(table);
  const [chosen, setChosen] = useState<string | null>(null);
  /** Held by keys, and where it floats. */
  const [carried, setCarried] = useState<({ id: string } & Point) | null>(null);
  /** Between the fingers. */
  const [dragged, setDragged] = useState<string | null>(null);
  /** Where the piece in hand would come to lie. */
  const [here, setHere] = useState<{ id: string; pose: Pose } | null>(null);
  const [help, setHelp] = useState<Advice | null>(null);
  const [isTouched, setTouched] = useState(false);
  const [hasTurned, setTurned] = useState(false);
  const [isDone, setDone] = useState(false);
  const [isHeard, setHeard] = useState(false);
  useEnding(isDone, isHeard, env, api);
  const isActive = !isDone && !env.paused && !env.reveal;

  /* ---------- What counts ---------- */

  const told = useRef(new Set<string>());
  const tell = (question: string, correct: boolean) => {
    if (told.current.has(question)) return;
    told.current.add(question);
    api.attempt({ question, correct });
  };
  const say = (phrase: Phrase, id: string) => api.announce(t(phrase, { piece: t(partOf(puzzle, id).name) }));

  const finish = () => {
    setDone(true);
    setChosen(null);
    setCarried(null);
    setHere(null);
    setHelp(null);
    if (!env.reveal) api.sfx('win');
    api.announce(t(puzzle.name));
    void heard(api.say(puzzle.name), env.speed).then(() => setHeard(true));
  };
  const change = (next: Table) => {
    if (isDone) return;
    const full = isFull(puzzle, next);
    const before = live.current;
    live.current = full ? settle(puzzle, next) : next;
    setTable(live.current);
    const inside = puzzle.parts.filter(({ id }) => live.current[id].on === 'figure').map(({ id }) => id);
    if (inside.length > puzzle.parts.filter(({ id }) => before[id].on === 'figure').length) api.note(MELODY[Math.min(inside.length, MELODY.length) - 1], { instrument: 'marimba' });
    if (!full) return;
    if (!env.reveal) for (const id of isFree ? [...inside, 'figure'] : inside) tell(id, true);
    finish();
  };

  /** A piece lies well when the others still have room. This is found out after it has landed, because it can take a moment. */
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  const judge = (id: string) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      if (live.current[id].on === 'figure' && isPossible(puzzle, live.current)) tell(id, true);
    }, 400);
    timers.current.add(timer);
  };

  /* ---------- Laying ---------- */

  const goHome = (id: string) => {
    setChosen(null);
    if (live.current[id].on === 'tray') return;
    if (help) setHelp({ ...help, away: help.away.filter((away) => away !== id) });
    change(put(live.current, id, { on: 'tray' }));
    say(S.isBack, id);
  };
  /** Lays a piece at a point. Returns false when it has to shake its head. */
  const lay = (id: string, point: Point, reach: number): boolean => {
    if (!isFree) {
      setChosen(null);
      const meant = meantPlace(puzzle, live.current, id, point);
      if (!meant) return true;
      if (meant.isRight) {
        api.sfx('drop');
        tell(id, true);
        say(S.fits, id);
        setHelp(null);
        change(put(live.current, id, { x: meant.place.x, y: meant.place.y, on: 'figure' }));
        return true;
      }
      tell(id, false);
      api.sfx('retry');
      api.announce(t(S.notHere));
      return false;
    }
    api.sfx('drop');
    const next = layDown(puzzle, live.current, id, { ...live.current[id], ...point }, reach);
    const fits = next[id].on === 'figure';
    setChosen(fits ? null : id);
    if (fits) setHelp(null);
    say(fits ? S.fits : S.isLying, id);
    change(next);
    if (fits) judge(id);
    return true;
  };

  /** Turns or flips a piece. When it fits after that, it slides into its place. */
  const swing = (id: string, how: typeof flipped) => {
    if (!isFree || !isActive) return;
    setTurned(true);
    setTouched(true);
    setChosen(id);
    const spot = how(live.current[id]);
    const next = spot.on === 'board' && carried?.id !== id ? layDown(puzzle, live.current, id, spot, REACH.turn) : put(live.current, id, spot);
    api.announce(t(S.turned, { piece: t(partOf(puzzle, id).name), degrees: n(spot.turn * 45) }));
    change(next);
    if (next[id].on === 'figure') judge(id);
    if (carried?.id === id) look(id, carried);
  };
  const turn = (id: string, by = 1) => {
    api.sfx('turn');
    swing(id, (spot) => turned(spot, by));
  };
  const flip = (id: string) => {
    if (partOf(puzzle, id).piece.kind !== 'slant') return turn(id, 2);
    api.sfx('flip');
    swing(id, flipped);
  };

  /* ---------- Where it would go ---------- */

  const aim = useRef<{ id: string; point: Point; timer: number } | null>(null);
  const look = (id: string, point: Point) => {
    const pose = { ...live.current[id], ...point };
    const meant = isFree ? null : meantPlace(puzzle, live.current, id, point);
    const spot = isFree ? snap(puzzle, live.current, id, pose, REACH.drop) : meant?.isRight ? meant.place : null;
    // Most of the time it is still the same spot, and nothing has to be drawn again.
    setHere((before) => (before && spot && before.id === id && isSameSpot(before.pose, spot) ? before : spot && { id, pose: spot }));
  };
  const stopLooking = () => {
    if (aim.current) clearTimeout(aim.current.timer);
    aim.current = null;
    setHere(null);
  };
  useEffect(() => () => clearTimeout(aim.current?.timer), []);

  /* ---------- Help ---------- */

  const onHint = useEffectEvent(() => {
    if (!isActive) return;
    setTouched(true);
    // The first hint shows a piece and its place, the second one lays it there.
    if (help) {
      setHelp(null);
      setChosen(null);
      api.sfx('whoosh');
      say(S.fits, help.id);
      return change(follow(live.current, help));
    }
    const advice = advise(puzzle, live.current, chosen);
    setHelp(advice);
    if (!advice) return;
    if (advice.away.length > 0) say(S.hintAway, advice.away[0]);
    else say(S.hintPiece, advice.id);
  });
  useEffect(() => {
    if (env.hint > 0) onHint();
  }, [env.hint]);
  const onReveal = useEffectEvent(() => {
    if (!isDone) change(settle(puzzle, live.current));
  });
  useEffect(() => {
    if (env.reveal) onReveal();
  }, [env.reveal]);

  return {
    table, chosen, dragged, carried, here, help, isActive, isDone, isTouched, hasTurned,
    /** A finger or the mouse. */
    tap(id: string) {
      setTouched(true);
      const { on } = live.current[id];
      if (!isFree && on === 'figure') return api.note(MELODY[puzzle.parts.findIndex((part) => part.id === id) % MELODY.length], { instrument: 'marimba' });
      const isNew = chosen !== id;
      if (isFree && !(isNew && (env.tapMode || on === 'figure'))) return turn(id);
      api.sfx('pick');
      setChosen(isNew ? id : null);
    },
    /** The board was tapped: the chosen piece goes there. */
    send(point: Point) {
      if (!chosen || !isActive) return;
      setTouched(true);
      lay(chosen, point, REACH.send);
    },
    pick(id: string) {
      setTouched(true);
      setChosen(isFree ? id : null);
      setCarried(null);
      setDragged(id);
      api.sfx('pick');
    },
    drag(id: string, point: Point) {
      if (aim.current) aim.current.point = point;
      else
        aim.current = {
          id,
          point,
          timer: window.setTimeout(() => {
            const last = aim.current!;
            aim.current = null;
            look(last.id, last.point);
          }, LOOK),
        };
    },
    /** Without a point the game was interrupted, and the piece goes back to where it was. */
    drop(id: string, point: Point | null, isOverTray: boolean): boolean {
      stopLooking();
      setDragged(null);
      if (!point || !isActive) return true;
      if (isOverTray) {
        api.sfx('drop');
        goHome(id);
        return true;
      }
      return lay(id, point, REACH.drop);
    },
    turn,
    flip,
    goHome,
    /** Keys: `point` is where the piece floats now. */
    carry(id: string, point: Point) {
      setTouched(true);
      if (carried?.id !== id) {
        api.sfx('pick');
        say(S.inHand, id);
      } else api.sfx('step');
      setChosen(id);
      setCarried({ id, ...point });
      look(id, point);
    },
    putDown() {
      if (!carried) return;
      setCarried(null);
      setHere(null);
      lay(carried.id, carried, REACH.send);
    },
    letGo() {
      setCarried(null);
      setHere(null);
    },
    /** The colour of a piece in the finished picture. */
    lookOf(id: string) {
      const index = puzzle.parts.findIndex((part) => part.id === id);
      const { piece, paint } = puzzle.parts[index];
      if (!isDone || !piece.kind) return paint;
      const own = puzzle.places.find((place) => covers(piece, table[id], place));
      return (own ?? puzzle.places[index]).paint;
    },
  };
}
