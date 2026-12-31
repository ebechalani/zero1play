import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { heard, useEnding, useKeys, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board, type Refusal } from './Board.tsx';
import type { SudokuConfig, SudokuRound } from './logic.ts';
import { questionsOf } from './questions.ts';
import { planRoom, SMALLEST, type RoomWish } from './room.ts';
import { Sign, SignPaints, useNames } from './Sign.tsx';
import { S } from './strings.ts';
import './sudoku.css';
import { boardOf, clashes, nextStep, type Cage, type Puzzle, type Unit } from './think.ts';
import { ERASER, Tray } from './Tray.tsx';
import { useCarry } from './useCarry.ts';

/** Milliseconds: how long a sign that does not fit can be seen, from bow to bow, and for the whole solution. */
const REFUSAL = 1500;
const BOW = 170;
const SHOW = 1800;
/** Milliseconds without a new size, before a board is chosen that fits. */
const SETTLE = 80;
/** Any of these notes sound good together, one for each sign. */
const TUNE = [60, 62, 64, 67, 69, 72, 74, 76, 79];

/** What a hint points at. */
interface Help {
  cell: number;
  sign: number;
  units: Unit[];
  cage: Cage | null;
}

const hasNotes = ({ size, cages }: Puzzle) => size === 9 || (cages.length > 0 && size > 3);
/** On an easy board nothing wrong can stay, so there is nothing to rub out. */
const hasEraser = ({ cages }: Puzzle, { gaps }: SudokuRound['wish']) => cages.length > 0 || gaps !== 'few';

export function Stage(props: StageProps<SudokuConfig, SudokuRound>) {
  const { round, env } = props;
  const root = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(root);
  /** Decided once: nobody gets another puzzle in the middle because a window has changed. */
  const [puzzle, setPuzzle] = useState<Puzzle | null>(round.smaller ? null : round.puzzle);
  const roomFor = (one: Puzzle) => {
    const { size, cages } = one;
    const wish: RoomWish = { width, height, size, hasBlocks: cages.length === 0, buttons: size + Number(hasNotes(one)) + Number(hasEraser(one, round.wish)), scale: env.scale, isRtl: env.dir === 'rtl' };
    return planRoom(wish);
  };
  const isTight = width > 0 && roomFor(round.puzzle).cell < SMALLEST;
  useEffect(() => {
    if (puzzle || width === 0) return;
    // The first size is not the last one: the words of the helper are still finding their place.
    const timer = setTimeout(() => setPuzzle(isTight ? round.smaller : round.puzzle), SETTLE);
    return () => clearTimeout(timer);
  }, [puzzle, width, height, isTight, round]);
  return (
    <div ref={root} className="sd-stage" style={{ '--z1-speed': env.speed } as CSSProperties} data-calm={env.reducedMotion || undefined}>
      <SignPaints />
      {puzzle && width > 0 && <Game {...props} puzzle={puzzle} room={roomFor(puzzle)} />}
    </div>
  );
}

interface GameProps extends StageProps<SudokuConfig, SudokuRound> {
  puzzle: Puzzle;
  room: ReturnType<typeof planRoom>;
}

function Game({ round, roundIndex, puzzle, room, env, api }: GameProps) {
  const { size, given, solution, cages } = puzzle;
  const { t, n, spoken, lang } = useLocale();
  const nameOf = useNames(round, env.resource);
  const [questions] = useState(() => questionsOf(puzzle));
  const [start] = useState(() => nextStep(puzzle, given)!);
  const isEasy = round.wish.gaps === 'few' && cages.length === 0;

  const [cells, setCells] = useState(given);
  const [notes, setNotes] = useState<number[]>(() => given.map(() => 0));
  // The first gap is chosen already, so that a tap on any sign does something.
  const [chosen, setChosen] = useState<number | null>(isEasy || roundIndex === 0 ? start.cell : null);
  const [active, setActive] = useState(start.cell);
  const [held, setHeld] = useState<number | null>(null);
  const [lit, setLit] = useState<number | null>(null);
  const [isPencil, setPencil] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [help, setHelp] = useState<Help | null>(null);
  const [cheering, setCheering] = useState<ReadonlySet<number>>(new Set());
  const [isTouched, setTouched] = useState(false);
  const [bowing, setBowing] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const answered = useRef(new Set<string>());
  const root = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);

  const isDone = !cells.includes(0);
  const isLocked = env.paused || env.reveal || isDone;
  const play = (sign: number, volume = 0.6) => api.note(TUNE[sign - 1], { instrument: 'marimba', seconds: 0.4, volume });
  const squareOf = (cell: number) => root.current?.querySelector(`[data-cell="${cell}"]`) ?? null;

  /* ---------- Putting in and taking out ---------- */

  /** Fills a square with a sign that has nothing against it, and tells about every row that is right now. */
  const fill = (before: number[], cell: number, sign: number, isFound = true) => {
    const after = before.map((old, i) => (i === cell ? sign : old));
    const { of, peers } = boardOf(puzzle);
    setCells(after);
    setNotes(notes.map((set, i) => (i === cell ? 0 : peers[cell].includes(i) ? set & ~(1 << (sign - 1)) : set)));
    setLit(sign);
    setRefusal(null);
    setHelp(null);
    api.announce(nameOf(sign));
    const whole = of[cell].filter((unit) => unit.cells.every((one) => after[one]));
    setCheering(new Set(whole.flatMap((unit) => unit.cells)));
    const right = questions.filter(({ id, cells: mine }) => !answered.current.has(id) && mine.includes(cell) && mine.every((one) => after[one] === solution[one]));
    for (const { id } of right) answered.current.add(id);
    // A gap that a hint has filled is nobody's answer. A row was thought about all the same.
    const told = right.filter(({ cells: mine }) => isFound || mine.length > 1);
    for (const { id } of told) api.attempt({ question: id, correct: true });
    if (told.length === 0) play(sign);
    else api.sparkle(squareOf(cell));
  };

  const put = (cell: number, sign: number, from: number | null = null) => {
    const before = cells.map((old, i) => (i === from ? 0 : old));
    const { twins, cage } = clashes(puzzle, before, cell, sign);
    if (twins.length === 0 && !cage) {
      setChosen(null);
      return fill(before, cell, sign);
    }
    setRefusal({ cell, sign, twins, cage });
    setChosen(cell);
    setLit(null);
    const question = questions.find(({ cells: mine }) => mine.includes(cell));
    if (question) api.attempt({ question: question.id, correct: false });
    api.announce(cage && twins.length === 0 ? t(S.wanted, { n: n(cage.total) }) : t(S.twin));
  };
  useEffect(() => {
    if (!refusal) return;
    const timer = setTimeout(() => setRefusal(null), REFUSAL / env.speed);
    return () => clearTimeout(timer);
  }, [refusal, env.speed]);

  const clear = (cell: number) => {
    if (given[cell] || (!cells[cell] && !notes[cell])) return api.sfx('bump');
    setCells(cells.map((old, i) => (i === cell ? 0 : old)));
    if (!cells[cell]) setNotes(notes.map((set, i) => (i === cell ? 0 : set)));
    setLit(null);
    setHelp(null);
    setRefusal(null);
    api.sfx('whoosh');
    api.announce(t(S.empty));
  };

  /** Somebody wants this sign in this square: with a tap, a digit or a pull. */
  const use = (cell: number, sign: number) => {
    setTouched(true);
    setHeld(null);
    if (sign === ERASER) return clear(cell);
    if (given[cell]) {
      setLit(given[cell]);
      return api.sfx('bump');
    }
    if (isPencil && !cells[cell]) {
      setNotes(notes.map((set, i) => (i === cell ? set ^ (1 << (sign - 1)) : set)));
      return api.sfx('tap');
    }
    if (cells[cell] === sign) return clear(cell);
    put(cell, sign);
  };

  const pressSquare = (cell: number) => {
    if (isLocked) return;
    setTouched(true);
    setRefusal(null);
    if (held !== null && !given[cell]) {
      if (isPencil) setChosen(cell);
      return use(cell, held);
    }
    setHeld(null);
    const sign = cells[cell];
    setLit(sign || null);
    setChosen(given[cell] ? null : cell);
    if (sign) play(sign);
    else api.sfx('tap');
  };
  const pressSign = (sign: number) => {
    if (isLocked) return;
    if (chosen !== null && (sign !== ERASER || cells[chosen] || notes[chosen])) return use(chosen, sign);
    // No square yet: the sign waits in the hand, and all of its kind light up.
    setTouched(true);
    setChosen(null);
    setHeld(held === sign ? null : sign);
    setLit(sign === ERASER || held === sign ? null : sign);
    if (sign === ERASER) api.sfx('pick');
    else play(sign);
  };

  /** Digits go where the focus is. They leave the square chosen, so that the arrows go on from there. */
  const target = () => chosen ?? (root.current?.querySelector('.sd-board')?.contains(document.activeElement) ? active : null);
  useKeys({
    lang,
    paused: isLocked,
    signs: 'digits',
    onSign: (key) => {
      const sign = Number(key);
      if (!(sign >= 1 && sign <= size)) return false;
      const cell = target();
      if (cell === null) return pressSign(sign);
      use(cell, sign);
      setChosen(cell);
    },
    onDelete: () => {
      const cell = target();
      if (cell !== null) clear(cell);
    },
  });

  const { carried, handlers } = useCarry(root, ghost, {
    isLocked,
    lift: room.cell * 0.7,
    signAt: (cell) => (given[cell] ? null : cells[cell] || null),
    onLift: () => {
      setTouched(true);
      setHeld(null);
      setRefusal(null);
      api.sfx('pick');
    },
    onDrop: ({ sign, from, over }) => {
      if (over === from) return;
      if (over === null) return void (from !== null && clear(from));
      if (given[over]) return api.sfx('bump');
      setChosen(null);
      if (from === null && isPencil) return use(over, sign);
      if (cells[over] !== sign) put(over, sign, from);
    },
  });

  /* ---------- Help ---------- */

  const giveHint = useEffectEvent((level: number) => {
    if (isDone) return;
    const wrong = cells.findIndex((sign, cell) => sign !== 0 && sign !== solution[cell]);
    const step = wrong < 0 ? nextStep(puzzle, cells) : null;
    // Before anything else is found, a square that leads nowhere has to be looked at again.
    const found: Help = step ? { cell: step.cell, sign: step.sign, units: step.units, cage: step.cage } : { cell: wrong, sign: solution[wrong], units: [], cage: null };
    setHeld(null);
    setTouched(true);
    setActive(found.cell);
    if (level > 1) {
      const others = clashes(puzzle, cells, found.cell, found.sign).twins;
      fill(cells.map((sign, cell) => (others.includes(cell) && !given[cell] ? 0 : sign)), found.cell, found.sign, false);
      setChosen(null);
      setHelp(found);
      return;
    }
    setChosen(found.cell);
    setLit(step?.why === 'place' ? found.sign : null);
    setHelp(found);
    const [unit] = found.units;
    void api.say(spoken(!step ? S.again : step.why === 'place' ? S.onlyPlace : step.cage ? S.cage : found.units.length > 1 ? S.several : S[unit.kind]));
  });
  useEffect(() => {
    if (env.hint > 0) giveHint(env.hint);
  }, [env.hint]);

  const showNext = useEffectEvent((all: boolean) => {
    const next = cells.findIndex((sign, cell) => sign !== solution[cell]);
    if (next >= 0) setCells(all ? solution : cells.map((sign, cell) => (cell === next ? solution[cell] : sign)));
  });
  useEffect(() => {
    if (!env.reveal) return;
    if (env.reducedMotion) return showNext(true);
    const timer = setInterval(() => showNext(false), SHOW / env.speed / given.filter((sign) => !sign).length);
    return () => clearInterval(timer);
  }, [env.reveal, env.reducedMotion, env.speed, given]);

  /* ---------- The end: every sign takes a bow ---------- */

  const isRight = isDone && !env.reveal;
  const bow = useEffectEvent((sign: number) => {
    setBowing(sign);
    play(sign, 0.5);
  });
  useEffect(() => {
    if (!isRight) return;
    const timers = Array.from({ length: size }, (_, i) => setTimeout(() => bow(i + 1), (350 + i * BOW) / env.speed));
    let isGone = false;
    void heard(undefined, env.speed).then(() => {
      if (!isGone) setHeard(true);
    });
    return () => {
      isGone = true;
      timers.forEach(clearTimeout);
    };
  }, [isRight, size, env.speed]);
  useEnding(isRight, isHeard, env, api);

  /* ---------- What there is to see ---------- */

  const isInviting = !isTouched && !env.reveal && roundIndex === 0 && env.hint === 0;
  const signs = Array.from({ length: size }, (_, i) => i + 1);
  const complete = new Set(signs.filter((sign) => cells.filter((one) => one === sign).length === size));
  const looked = help?.units ?? (isInviting ? start.units : []);
  const shownCells = carried?.from == null ? cells : cells.map((sign, cell) => (cell === carried.from ? 0 : sign));
  return (
    <div ref={root} className="sd-game" {...handlers}>
      <Board
        {...{ puzzle, room, notes, active, refusal, cheering, bowing, isInviting, isDone }}
        looks={round}
        resource={env.resource}
        cells={shownCells}
        chosen={env.reveal || isDone ? null : chosen}
        lit={isDone ? null : (carried?.sign ?? lit)}
        glowing={env.reveal || isDone ? [] : looked}
        glowingCage={isDone ? null : (help?.cage ?? (isInviting ? start.cage : null))}
        over={carried?.over ?? null}
        isCalling={(held !== null && held !== ERASER) || carried !== null}
        onPress={pressSquare}
        onWalk={(cell) => {
          setActive(cell);
          if (isLocked) return;
          setChosen(given[cell] ? null : cell);
          setLit(cells[cell] || null);
          setTouched(true);
        }}
        onFocus={setActive}
      />
      <Tray
        {...{ size, room, held, complete, isInviting, isPencil }}
        looks={round}
        resource={env.resource}
        glowing={null}
        hasPencil={hasNotes(puzzle)}
        hasEraser={hasEraser(puzzle, round.wish)}
        onSign={pressSign}
        onPencil={() => {
          if (isLocked) return;
          setPencil(!isPencil);
          setTouched(true);
          api.sfx(isPencil ? 'close' : 'open');
        }}
      />
      <span ref={ghost} className="sd-ghost" data-signs={round.signs} hidden={!carried} aria-hidden="true" style={{ '--c': `${room.cell}px` } as CSSProperties}>
        {carried && <span className="sd-tile"><Sign sign={carried.sign} looks={round} resource={env.resource} /></span>}
      </span>
    </div>
  );
}
