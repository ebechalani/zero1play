import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, useEnding, useLater, useShownSteps, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { looksSame, type Point, type Pose } from './geometry.ts';
import { covers, type Puzzle } from './puzzle.ts';
import { S } from './strings.ts';
import { advise, deal, flipped, follow, isFull, isPossible, layDown, meantPlace, partOf, put, settle, snap, turned, wayToEnd, type Advice, type Table } from './table.ts';

/** How near a piece has to be, in sides of the small square: dropped by hand, sent there by a tap or by keys, and after a turn. */
const REACH = { drop: 0.55, send: 0.85, turn: 0.35 } as const;
/** Each piece that finds its place plays the next note of a melody that climbs. */
const MELODY = [60, 62, 64, 67, 69, 72, 76, 79];
/** Milliseconds between two looks at where a dragged piece would go, so slow computers can keep up. */
const LOOK = 40;
/** Milliseconds until the last piece has landed, until the finished picture has come to life, and until a piece was judged. */
const [LANDED, ALIVE, JUDGED] = [550, 500, 400];
/** Milliseconds between two pieces of the shown solution. */
const SHOWN = 900;
/** Small hands often tap twice. So soon after the first tap the second one is no other wish. */
const TWICE = 300;

const isSameSpot = (one: Pose, other: Pose) => Math.hypot(one.x - other.x, one.y - other.y) < 0.001 && one.turn === other.turn && one.flip === other.flip;

interface Options {
  puzzle: Puzzle;
  env: StageEnv;
  api: StageApi;
}

/** Everything that happens on the table, whether by finger, mouse, keys or help. */
export function useTangram({ puzzle, env, api }: Options) {
  const { t, n, spoken } = useLocale();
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
  /** Somebody has taken a piece along, and not only turned it. */
  const [hasMoved, setMoved] = useState(false);
  const [isDone, setDone] = useState(false);
  const [isHeard, setHeard] = useState(false);
  useEnding(isDone, isHeard, env, api);
  const { later } = useLater(env.held);
  /** The last piece that did not fit where a tap or a key had sent it, so that it shakes its head. */
  const [refused, setRefused] = useState({ id: '', count: 0 });
  const isActive = !isDone && !env.paused && !env.reveal;

  /* ---------- What counts ---------- */

  const told = useRef(new Set<string>());
  const tell = (question: string, correct: boolean) => {
    if (told.current.has(question)) return;
    told.current.add(question);
    // A right piece has its note already. The sound of the player on top of it would be one too many.
    api.attempt({ question, correct, quiet: correct });
  };
  const say = (phrase: Phrase, id: string) => api.announce(t(phrase, { piece: t(partOf(puzzle, id).name) }));

  const finish = () => {
    setDone(true);
    setChosen(null);
    setCarried(null);
    setHere(null);
    setHelp(null);
    api.announce(t(puzzle.name));
    // One after the other: the piece lands, the picture opens its eyes, and then it is named.
    later(() => {
      if (!env.reveal) api.sfx('star');
      later(() => void heard(api.say(puzzle.name), env.speed).then(() => setHeard(true)), ALIVE / env.speed);
    }, LANDED / env.speed);
  };
  const change = (next: Table) => {
    if (isDone) return;
    const full = isFull(puzzle, next);
    const before = live.current;
    live.current = full ? settle(puzzle, next) : next;
    setTable(live.current);
    const inside = puzzle.parts.filter(({ id }) => live.current[id].on === 'figure').map(({ id }) => id);
    if (inside.length > puzzle.parts.filter(({ id }) => before[id].on === 'figure').length) {
      api.note(MELODY[Math.min(inside.length, MELODY.length) - 1], { instrument: 'marimba' });
      if (!env.reveal) api.mascot('happy', 1300);
    }
    if (!full) return;
    if (!env.reveal) for (const id of isFree ? [...inside, 'figure'] : inside) tell(id, true);
    finish();
  };

  /** A piece lies well when the others still have room. This is found out after it has landed, because it can take a moment. */
  const judge = (id: string) =>
    later(() => {
      if (live.current[id].on === 'figure' && isPossible(puzzle, live.current)) tell(id, true);
    }, JUDGED);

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
      const meant = meantPlace(puzzle, live.current, id, point);
      // A tap beside all places: the piece still waits for a better one.
      if (!meant) return true;
      setChosen(null);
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
      setRefused(({ count }) => ({ id, count: count + 1 }));
      api.announce(t(S.notHere));
      return false;
    }
    setMoved(true);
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
    const inHand = dragged ?? carried?.id ?? null;
    // The first hint shows a piece and its place, the second one lays it there, unless the child is just doing that.
    if (help && help.id !== inHand) {
      setHelp(null);
      setChosen(null);
      api.sfx('whoosh');
      say(S.fits, help.id);
      void api.say(spoken(S.fits, { piece: spoken(partOf(puzzle, help.id).name) }));
      return change(follow(live.current, help));
    }
    const advice = advise(puzzle, live.current, inHand ?? chosen);
    setHelp(advice);
    if (!advice) return;
    const { id, spot, away } = advice;
    // With its ring a piece shows that it can be turned, and the slanted one has its button.
    if (isFree && !inHand) setChosen(id);
    const words = away.length > 0 ? S.hintAway : isFree ? howToTurn(id, spot) : S.hintPiece;
    const { name } = partOf(puzzle, away[0] ?? id);
    void api.say(spoken(words, { piece: spoken(name) }));
    api.announce(t(words, { piece: t(name) }));
  });
  const howToTurn = (id: string, spot: Pose) => {
    const { piece } = partOf(puzzle, id);
    const { turn, flip } = live.current[id];
    if (piece.kind === 'slant' && flip !== spot.flip) return S.hintFlip;
    return looksSame(piece.kind!, { turn, flip }, spot) ? S.hintPiece : S.hintTurn;
  };
  useEffect(() => {
    if (env.hint > 0) onHint();
  }, [env.hint]);

  /** The shown solution goes on from what the child has laid, one piece after the other. */
  const [answer, setAnswer] = useState<Table[]>([]);
  const shown = useShownSteps(answer.length, SHOWN, env);
  const onReveal = useEffectEvent(() => {
    setHelp(null);
    setChosen(null);
    setAnswer(wayToEnd(puzzle, live.current));
  });
  useEffect(() => {
    if (env.reveal) onReveal();
  }, [env.reveal]);
  const onShown = useEffectEvent(() => change(answer[shown - 1]));
  useEffect(() => {
    if (shown > 0) onShown();
  }, [shown]);

  /** Nothing stays in the hand behind a menu. */
  useEffect(() => {
    if (!env.paused) return;
    setCarried(null);
    setHere(null);
  }, [env.paused]);

  const lastTap = useRef({ id: '', at: -Infinity });

  return {
    table, chosen, dragged, carried, here, help, refused, isActive, isDone, isTouched, hasTurned, hasMoved,
    /** A finger or the mouse. */
    tap(id: string) {
      setTouched(true);
      const { on } = live.current[id];
      if (!isFree && on === 'figure') return api.note(MELODY[puzzle.parts.findIndex((part) => part.id === id) % MELODY.length], { instrument: 'marimba' });
      const isNew = chosen !== id;
      const isTwice = lastTap.current.id === id && performance.now() - lastTap.current.at < TWICE;
      lastTap.current = { id, at: performance.now() };
      if (!isFree && isTwice) return;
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
      setMoved(true);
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
