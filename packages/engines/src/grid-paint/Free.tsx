// Painting without anything to follow. The youngest have a rainbow at their finger: whatever they
// touch gets the next colour. Older ones choose colours, and on the big board mirrors paint along.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { svgPicture, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board, type BoardHandle } from './Board.tsx';
import { hop } from './hop.ts';
import { KeptSheet } from './KeptSheet.tsx';
import { planRoom } from './layout.ts';
import type { GridPaintConfig, GridPaintRound, Size } from './logic.ts';
import { imagesOf } from './painting.ts';
import { RAINBOW, type PaintName, type Shape } from './paints.ts';
import { PaintBox } from './Piece.tsx';
import { Pots, ToolButton } from './Pots.tsx';
import { COLOUR_NAMES, S } from './strings.ts';
import { useDigits } from './useDigits.ts';
import { useJustPainted } from './useJustPainted.ts';

/** The longer side first. */
const BOARDS: Record<Size, [number, number]> = { small: [4, 3], medium: [6, 4], large: [8, 6] };
const POTS: PaintName[] = ['coral', 'yellow', 'leaf', 'blue', 'purple', 'pink'];
/** Every round has another stamp. All of them look the same in an upright mirror, and the first two in every mirror. */
const STAMPS: Shape[] = ['square', 'circle', 'triangle'];
/** Steps of a scale in which nothing sounds wrong. */
const SCALE = [0, 2, 4, 7, 9];
/** Milliseconds for one column when the picture is played. */
const BEAT = 230;

export function Free({ round: { size, seed, mirrors }, roundIndex, env, api }: StageProps<GridPaintConfig, GridPaintRound>) {
  const { t, n } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<BoardHandle>(null);
  const picture = useRef<SVGSVGElement>(null);
  const { width, height } = useStageSize(stage);
  const [long, short] = BOARDS[size];
  /** Whoever turns the tablet keeps the picture as it is. */
  const [begunTall, setBegunTall] = useState<boolean | null>(null);
  const isTall = begunTall ?? height > width * 1.1;
  const [cols, rows] = isTall ? [short, long] : [long, short];

  const isRainbow = size === 'small';
  const stamp = STAMPS[roundIndex % STAMPS.length]!;
  const [kinds] = useState(() => (isRainbow ? RAINBOW : POTS).map((paint) => ({ shape: stamp === 'triangle' && mirrors > 1 ? 'square' : stamp, turn: 0, paint }) as const));
  const [chosen, setChosen] = useState(1 + (seed % POTS.length));
  const [cells, setCells] = useState(() => Array.from({ length: long * short }, () => 0));
  const now = useRef(cells);
  const justPainted = useJustPainted();
  /** The next colour of the rainbow. */
  const next = useRef(seed % kinds.length);
  /** The column that is played now. Null until the picture is finished. */
  const [beat, setBeat] = useState<number | null>(null);
  const isFinished = beat !== null;
  const locked = env.paused || env.reveal || isFinished;
  const mirror = mirrors > 0 ? { across: true, down: mirrors > 1 } : undefined;

  /** The board is an instrument: to the right and upwards the notes get higher. */
  const ring = (index: number, volume = 0.5) => {
    const step = (index % cols) + 2 * (rows - 1 - Math.floor(index / cols));
    api.note(57 + SCALE[step % 5]! + 12 * Math.floor(step / 5), { instrument: 'xylophone', seconds: 0.4, volume });
  };
  const paint = (index: number, kind = chosen) => {
    let dabOf = kind;
    if (isRainbow) {
      if (next.current + 1 === now.current[index]) next.current = (next.current + 1) % kinds.length;
      dabOf = next.current + 1;
      next.current = (next.current + 1) % kinds.length;
    }
    if (now.current[index] === dabOf) return;
    const places = imagesOf(index, cols, rows, mirrors);
    now.current = now.current.map((before, i) => (places.includes(i) ? dabOf : before));
    setCells(now.current);
    justPainted.remember(index);
    if (begunTall === null) setBegunTall(isTall);
    if (dabOf === 0) return api.sfx('tap');
    ring(index);
  };
  const again = (index: number) => (chosen === 0 || justPainted.is(index) ? hop(sheet.current?.square(index), env) : paint(index, 0));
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
    if (kind > 0) void api.say(COLOUR_NAMES[POTS[kind - 1]!]);
  };
  useDigits(isRainbow ? -1 : POTS.length, choose);
  const finish = () => {
    if (locked) return;
    setBeat(0);
    api.attempt({ question: 'made', correct: true, quiet: true });
  };

  const keep = useEffectEvent(() => api.keep(svgPicture(picture.current!)));
  useEffect(() => {
    if (isFinished) keep();
  }, [isFinished]);

  // At the end the picture plays itself, column by column like a music box.
  const isPlayed = beat !== null && beat >= cols;
  const play = useEffectEvent((column: number) => {
    const painted = Array.from({ length: rows }, (_, row) => row * cols + column).filter((index) => now.current[index] !== 0);
    for (const index of painted) {
      ring(index, 0.6 / Math.sqrt(painted.length));
      hop(sheet.current?.square(index), env);
    }
  });
  const sparkle = useEffectEvent(() => api.sparkle(sheet.current?.element ?? null));
  useEffect(() => {
    if (beat === null || env.paused) return;
    if (isPlayed) return sparkle();
    play(beat);
    const timer = setTimeout(() => setBeat(beat + 1), BEAT / env.speed);
    return () => clearTimeout(timer);
  }, [beat, isPlayed, env.paused, env.speed]);
  useEnding(isFinished, isPlayed, env, api);

  const isEmpty = cells.every((kind) => kind === 0);
  const isFull = !cells.includes(0);
  const room = planRoom({ width, height, cols, rows, hasModel: false, mirror, buttons: isRainbow ? 1 : POTS.length + 2, scale: env.scale, isRtl: env.dir === 'rtl' });
  const nameOfKind = (kind: number) => (kind === 0 ? t(S.sponge) : t(COLOUR_NAMES[kinds[kind - 1]!.paint]));

  return (
    <div ref={stage} className="gp-stage" style={{ '--z1-speed': env.speed } as CSSProperties} data-calm={env.reducedMotion || undefined}>
      <PaintBox />
      {isFinished && (
        <div hidden>
          <KeptSheet ref={picture} {...{ cells, cols, kinds }} />
        </div>
      )}
      {width > 0 && (
        <>
          <Board
            ref={sheet}
            look="sheet"
            box={room.sheet}
            cell={room.cell}
            {...{ cols, cells, kinds, mirror }}
            signs
            isDone={isPlayed}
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
            kinds={isRainbow ? [] : kinds}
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
