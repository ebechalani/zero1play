// Painting without anything to follow. The youngest have a rainbow at their finger: whatever they
// touch gets the next colour. Older ones choose colours, and on the big board mirrors paint along.
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board, type BoardHandle } from './Board.tsx';
import { hop } from './hop.ts';
import { planRoom } from './layout.ts';
import type { GridPaintConfig, GridPaintRound, Size } from './logic.ts';
import { imagesOf } from './painting.ts';
import { dab, RAINBOW } from './paints.ts';
import { PaintBox } from './Piece.tsx';
import { Pots, ToolButton } from './Pots.tsx';
import { COLOUR_NAMES, S } from './strings.ts';
import { useDigits } from './useDigits.ts';

/** The longer side first. */
const BOARDS: Record<Size, [number, number]> = { small: [4, 3], medium: [6, 4], large: [8, 6] };
const COLOURS = RAINBOW.map(dab);
const POTS = (['coral', 'yellow', 'leaf', 'blue', 'purple', 'pink'] as const).map(dab);
/** Steps of a scale in which nothing sounds wrong. */
const SCALE = [0, 2, 4, 7, 9];

export function Free({ round: { size, seed, mirrors }, env, api }: StageProps<GridPaintConfig, GridPaintRound>) {
  const { t, n } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<BoardHandle>(null);
  const { width, height } = useStageSize(stage);
  const [long, short] = BOARDS[size];
  const isTall = height > width * 1.1;
  const [cols, rows] = isTall ? [short, long] : [long, short];

  const isRainbow = size === 'small';
  const kinds = isRainbow ? COLOURS : POTS;
  const [chosen, setChosen] = useState(1 + (seed % POTS.length));
  const [cells, setCells] = useState(() => Array.from({ length: long * short }, () => 0));
  const now = useRef(cells);
  /** The next colour of the rainbow. */
  const next = useRef(seed % COLOURS.length);
  const [isFinished, setIsFinished] = useState(false);
  const locked = env.paused || env.reveal || isFinished;
  const mirror = mirrors > 0 ? { across: true, down: mirrors > 1 } : undefined;

  const paint = (index: number, kind = chosen) => {
    let dabOf = kind;
    if (isRainbow) {
      if (next.current + 1 === now.current[index]) next.current = (next.current + 1) % COLOURS.length;
      dabOf = next.current + 1;
      next.current = (next.current + 1) % COLOURS.length;
    }
    if (now.current[index] === dabOf) return;
    const places = imagesOf(index, cols, rows, mirrors);
    now.current = now.current.map((before, i) => (places.includes(i) ? dabOf : before));
    setCells(now.current);
    if (dabOf === 0) return api.sfx('tap');
    // The board is an instrument: to the right and upwards the notes get higher.
    const step = (index % cols) + 2 * (rows - 1 - Math.floor(index / cols));
    api.note(57 + SCALE[step % 5]! + 12 * Math.floor(step / 5), { instrument: 'xylophone', seconds: 0.4, volume: 0.5 });
  };
  const again = (index: number) => (chosen === 0 ? hop(sheet.current?.square(index), env) : paint(index, 0));
  const press = (index: number) => {
    if (locked) return;
    if (!isRainbow && now.current[index] === chosen) again(index);
    else paint(index);
  };
  const pressLatest = useRef(press);
  useLayoutEffect(() => {
    pressLatest.current = press;
  });
  const [onPress] = useState(() => (index: number) => pressLatest.current(index));

  const choose = (kind: number) => {
    if (locked) return;
    setChosen(kind);
    api.sfx('pick');
  };
  useDigits(isRainbow ? -1 : POTS.length, choose);
  const finish = () => {
    if (locked) return;
    setIsFinished(true);
    api.sparkle(sheet.current?.element ?? null);
    api.attempt({ question: 'made', correct: true });
    api.complete();
  };

  const isEmpty = cells.every((kind) => kind === 0);
  const isFull = !cells.includes(0);
  const potKinds = isRainbow ? [] : POTS;
  const room = planRoom({ width, height, cols, rows, hasModel: false, mirror, buttons: isRainbow ? 1 : POTS.length + 2, scale: env.scale, isRtl: env.dir === 'rtl' });
  const nameOfKind = (kind: number) => (kind === 0 ? t(S.sponge) : t(COLOUR_NAMES[kinds[kind - 1]!.paint]));

  return (
    <div ref={stage} className="gp-stage" style={{ '--z1-speed': env.speed } as CSSProperties} data-calm={env.reducedMotion || undefined}>
      <PaintBox />
      {width > 0 && (
        <>
          <Board
            ref={sheet}
            look="sheet"
            box={room.sheet}
            cell={room.cell}
            {...{ cols, cells, kinds, mirror }}
            signs
            isDone={isFinished}
            calling={isEmpty ? { squares: [0], kind: kinds[isRainbow ? next.current : chosen - 1]! } : null}
            label={t(S.canvas, { cols: n(cols), rows: n(rows) })}
            nameOf={(index) => t(S.place, { row: n(Math.floor(index / cols) + 1), col: n((index % cols) + 1), thing: cells[index] ? nameOfKind(cells[index]) : t(S.empty) })}
            onPress={onPress}
            strokes={{
              locked,
              onDown: (index) => {
                if (!isRainbow && now.current[index] === chosen) return false;
                paint(index);
                return true;
              },
              onEnter: (index) => paint(index),
              onAgain: again,
              // The mouse paints without being pressed, but it never takes anything away.
              onHover: isRainbow ? (index) => now.current[index] === 0 && paint(index) : undefined,
            }}
          />
          <Pots
            room={room}
            label={t(S.colours)}
            kinds={potKinds}
            signs
            {...{ chosen, locked }}
            nameOf={nameOfKind}
            onChoose={choose}
            onDrop={(kind, x, y) => {
              const index = sheet.current?.hit(x, y);
              if (index != null) paint(index, kind);
            }}
          >
            <ToolButton look="finish" label={t(S.finish)} isResting={isEmpty} isCalling={isFull && !isFinished} onPress={finish}>
              <Icon name="check" />
            </ToolButton>
          </Pots>
        </>
      )}
    </div>
  );
}
