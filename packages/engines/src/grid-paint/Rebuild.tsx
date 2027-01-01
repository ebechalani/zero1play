// Copying, mirroring and laying a mosaic are the same work: our own squares become like others.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { heard, useEnding, useLater, useShownSteps, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board, type BoardHandle } from './Board.tsx';
import { designOf, imageOf, needsSigns } from './design.ts';
import { hop } from './hop.ts';
import { planRoom } from './layout.ts';
import type { GridPaintConfig, GridPaintRound, Side } from './logic.ts';
import { NAMES } from './names.ts';
import { differences, isRowMistaken, isRowRight, looksFinished, placesToShow, questionsOf, startingCells } from './painting.ts';
import { noteOf } from './paints.ts';
import { PaintBox } from './Piece.tsx';
import { Lens, Pots, ToolButton } from './Pots.tsx';
import { COLOUR_NAMES, DIFFERENT, S, tileName } from './strings.ts';
import { useDigits } from './useDigits.ts';
import { useJustPainted } from './useJustPainted.ts';

/** Milliseconds for one square of the solution, if there are only a few. */
const SHOW = 450;
/** From the landing of the last square to its name. */
const LANDING = 450;
/** Milliseconds between two sounds for a finished row. One quick stroke can finish eight of them. */
const CHEER = 700;
const OPPOSITE: Record<Side, Side> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };

export function Rebuild({ round, roundIndex, env, api }: StageProps<GridPaintConfig, GridPaintRound>) {
  const { t, n, spokenCount, listOf } = useLocale();
  const [design] = useState(() => designOf(round));
  const { cols, rows, kinds, target, given, axis } = design;
  const isMirror = axis !== null;
  const mirror = isMirror ? { across: axis === 'upright', down: axis === 'lying' } : undefined;
  const signs = needsSigns(kinds);

  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<BoardHandle>(null);
  const model = useRef<BoardHandle>(null);
  const { width, height } = useStageSize(stage);

  /* ---------- Painting ---------- */

  const [first] = useState(() => target.findIndex((kind, i) => kind !== 0 && !given[i]));
  const [chosen, setChosen] = useState(target[first] ?? 1);
  const [cells, setCells] = useState(() => startingCells(design));
  /** A quick stroke paints several squares before anything is drawn. */
  const now = useRef(cells);
  const rightRows = useRef(new Set<number>());
  const [isTouched, setIsTouched] = useState(false);
  const [isRight, setIsRight] = useState(false);
  const cheered = useRef(-CHEER);
  const [isHeard, setIsHeard] = useState(false);
  /** So many squares are different. Shown until somebody paints on. */
  const [count, setCount] = useState<number | null>(null);
  const [scan, setScan] = useState(0);
  const locked = env.paused || env.reveal || isRight;
  const { wait } = useLater(env.held);
  const justPainted = useJustPainted();

  const fill = (index: number, kind: number) => {
    now.current = now.current.map((before, i) => (i === index ? kind : before));
    setCells(now.current);
  };
  const paint = (index: number, kind = chosen) => {
    // A stroke that runs on over the last square must not spoil the finished picture.
    if (given[index] || now.current[index] === kind || differences(design, now.current).length === 0) return;
    fill(index, kind);
    justPainted.remember(index);
    setCount(null);
    setIsTouched(true);
    if (kind === 0) api.sfx('tap');
    else api.note(noteOf(kinds[kind - 1]!.paint), { instrument: 'marimba', seconds: 0.35, volume: 0.6 });
    const row = Math.floor(index / cols);
    if (!rightRows.current.has(row) && questionsOf(design).includes(row) && isRowRight(design, now.current, row)) {
      rightRows.current.add(row);
      const time = performance.now();
      const quiet = time - cheered.current < CHEER;
      if (!quiet) cheered.current = time;
      api.attempt({ question: `row-${row + 1}`, correct: true, quiet });
      api.sparkle(sheet.current?.square(index) ?? null);
    }
    if (differences(design, now.current).length === 0) setIsRight(true);
  };

  const choose = (kind: number) => {
    if (locked) return;
    setChosen(kind);
    setIsTouched(true);
    api.sfx('pick');
    // The youngest learn the names of the colours on the way.
    if (round.size === 'small' && round.mode !== 'mosaic' && kind > 0) void api.say(COLOUR_NAMES[kinds[kind - 1]!.paint]);
  };
  useDigits(kinds.length, choose);

  /** Whoever touches a square that is already there takes up its colour. */
  const pick = (index: number, square: HTMLElement | null | undefined) => {
    hop(square, env);
    const kind = target[index]!;
    if (kind === 0) api.sfx('tap');
    else {
      setChosen(kind);
      setIsTouched(true);
      api.note(noteOf(kinds[kind - 1]!.paint), { instrument: 'marimba', seconds: 0.35, volume: 0.6 });
    }
  };
  const press = (index: number) => {
    if (locked) return;
    paint(index, now.current[index] === chosen ? 0 : chosen);
  };
  const pressLatest = useRef(press);
  useLayoutEffect(() => {
    pressLatest.current = press;
  });
  const [onPress] = useState(() => (index: number) => pressLatest.current(index));

  /* ---------- Help, and the end ---------- */

  /** Squares that the second hint shows. They glow until they are right, and no others after them. */
  const [hinted, setHinted] = useState<number[]>([]);
  const compare = (isAsked: boolean) => {
    const different = differences(design, now.current).length;
    setCount(different);
    setScan((before) => before + 1);
    void api.say(spokenCount(DIFFERENT, different));
    if (!isAsked) return;
    // One report is enough: comparing is a good idea, whatever it finds.
    const mistaken = questionsOf(design).find((row) => !rightRows.current.has(row) && isRowMistaken(design, now.current, row));
    if (mistaken === undefined) api.sfx('count');
    else api.attempt({ question: `row-${mistaken + 1}`, correct: false });
  };
  const onHint = useEffectEvent(() => {
    compare(false);
    if (env.hint > 1) setHinted(placesToShow(design, now.current));
  });
  useEffect(() => {
    if (env.hint > 0) onHint();
  }, [env.hint]);

  const missing = useRef<number>(undefined);
  if (env.reveal) missing.current ??= differences(design, now.current).length;
  const toShow = missing.current ?? 0;
  // The last quarter of the time belongs to the finished picture and its name.
  const shownSteps = useShownSteps(toShow + Math.ceil(toShow / 3), SHOW, env);
  const isNamed = useRef(false);
  const showUpTo = useEffectEvent((steps: number) => {
    const open = differences(design, now.current);
    const next = open.slice(0, Math.max(0, open.length - toShow + steps));
    for (const index of next) fill(index, target[index]!);
    const last = target[next.at(-1) ?? -1];
    if (last) api.note(noteOf(kinds[last - 1]!.paint), { instrument: 'marimba', seconds: 0.35, volume: 0.35 });
    // A slow computer leaves out steps, so this is not always exactly the one after the last square.
    if (steps <= toShow || isNamed.current || !design.name) return;
    isNamed.current = true;
    void api.say(NAMES[design.name]);
  });
  useEffect(() => {
    if (shownSteps > 0) showUpTo(shownSteps);
  }, [shownSteps]);

  const celebrate = useEffectEvent(async () => {
    api.sparkle(sheet.current?.element ?? null);
    // First the sound of the last row, then the voice.
    await wait(LANDING / env.speed);
    await heard(design.name ? api.say(NAMES[design.name]) : undefined, env.speed);
    setIsHeard(true);
  });
  useEffect(() => {
    if (isRight) void celebrate();
  }, [isRight]);
  useEnding(isRight, isHeard, env, api);

  /* ---------- What there is to see ---------- */

  const room = planRoom({ width, height, cols, rows, hasModel: !isMirror, mirror, buttons: kinds.length + 2, scale: env.scale, isRtl: env.dir === 'rtl' });
  const nameOfKind = (kind: number) => {
    const found = kinds[kind - 1];
    if (!found) return t(S.sponge);
    const colour = t(COLOUR_NAMES[found.paint]);
    return round.mode === 'mosaic' ? t(tileName(found), { colour }) : colour;
  };
  const nameOfPlace = (index: number) => t(S.place, { row: n(Math.floor(index / cols) + 1), col: n((index % cols) + 1), thing: cells[index] ? nameOfKind(cells[index]) : t(S.empty) });
  const isDone = isRight || (env.reveal && differences(design, cells).length === 0);
  const shown = env.reveal || isDone ? [] : hinted.filter((i) => cells[i] !== target[i]);
  // In the first round, and for everybody who asks before the first touch.
  const invites = !isTouched && !env.reveal && (roundIndex === 0 || env.hint > 0);
  const glowing = isMirror ? [...shown, ...shown.map((i) => imageOf(i, design))] : shown;

  return (
    <div ref={stage} className="gp-stage" style={{ '--z1-speed': env.speed } as CSSProperties} data-calm={env.reducedMotion || undefined}>
      <PaintBox />
      {width > 0 && (
        <>
          {room.model && (
            <Board
              ref={model}
              look="model"
              box={room.model}
              cell={room.modelCell}
              {...{ cols, kinds, signs, isDone, scan }}
              cells={target}
              glowing={shown}
              calling={invites ? { squares: [first], kind: null } : null}
              label={t(S.model)}
              strokes={{ locked, onDown: (index) => (pick(index, model.current?.square(index)), true), onEnter: () => {}, onAgain: () => {} }}
            />
          )}
          {room.model && (
            <ul className="sr-only">
              {Array.from({ length: rows }, (_, y) => (
                <li key={y}>{t(S.row, { n: n(y + 1), things: listOf(target.slice(y * cols, (y + 1) * cols).map((kind) => (kind ? nameOfKind(kind) : t(S.empty)))) })}</li>
              ))}
            </ul>
          )}
          <Board
            ref={sheet}
            look="sheet"
            box={room.sheet}
            cell={room.cell}
            {...{ cols, kinds, signs, isDone, scan, cells, mirror, given, glowing }}
            glass={round.given ? OPPOSITE[round.given] : undefined}
            calling={invites ? { squares: isMirror ? [first, imageOf(first, design)] : [first], kind: kinds[target[first]! - 1]! } : null}
            label={t(S.canvas, { cols: n(cols), rows: n(rows) })}
            nameOf={nameOfPlace}
            onPress={onPress}
            strokes={{
              locked,
              onDown: (index) => {
                if (given[index]) {
                  pick(index, sheet.current?.square(index));
                  return true;
                }
                if (now.current[index] === chosen) return false;
                paint(index);
                return true;
              },
              onEnter: (index) => paint(index),
              onAgain: (index) => (chosen === 0 || justPainted.is(index) ? hop(sheet.current?.square(index), env) : paint(index, 0)),
            }}
          />
          <Pots
            room={room}
            label={t(round.mode === 'mosaic' ? S.tiles : S.colours)}
            {...{ kinds, signs, chosen, locked }}
            nameOf={nameOfKind}
            onChoose={choose}
            onDrop={(kind, x, y) => {
              const index = sheet.current?.hit(x, y);
              if (index != null) paint(index, kind);
            }}
          >
            <ToolButton look="compare" label={t(S.compare)} isCalling={count === null && !isDone && !locked && looksFinished(design, cells)} onPress={() => !locked && compare(true)}>
              {count === null || env.reveal ? <Lens /> : <b data-hint={env.hint > 0 || undefined}>{n(count)}</b>}
            </ToolButton>
          </Pots>
        </>
      )}
    </div>
  );
}
