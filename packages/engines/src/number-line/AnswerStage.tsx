import type { ReactNode } from 'react';
import { FitPieces, FitText, NumberPad, NumberTile, PadStage, Tile, type PieceState, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { typedAs, type Line } from './line.ts';
import { S } from './strings.ts';
import type { Answering } from './useAnswer.ts';
import { useNumbers } from './useNumbers.ts';

/** Where the dots of a die are, in a box of 60. */
const DOTS: Record<number, [number, number][]> = {
  1: [[30, 30]],
  2: [[16, 16], [44, 44]],
  3: [[14, 14], [30, 30], [46, 46]],
  4: [[16, 16], [44, 16], [16, 44], [44, 44]],
  5: [[15, 15], [45, 15], [30, 30], [15, 45], [45, 45]],
  6: [[16, 13], [44, 13], [16, 30], [44, 30], [16, 47], [44, 47]],
};
const Die = ({ value }: { value: number }) => (
  <svg viewBox="0 0 60 60" className="nl-die" aria-hidden>
    {DOTS[value].map(([x, y]) => (
      <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
        <circle r="7.8" fill="var(--color-purple-deep)" />
        <circle cx=".4" cy=".9" r="6.9" fill="var(--color-purple)" />
      </g>
    ))}
  </svg>
);

export interface AnswerStageProps {
  env: StageEnv;
  kind: 'dice' | 'choose' | 'type';
  answering: Answering;
  /** The number that is asked for, or null while nothing is. */
  answer: number | null;
  values: readonly number[];
  /** What has found its place already. */
  used?: readonly number[];
  per?: Line['per'];
  /** The street, the ruler or the pond. It gets a box with a size of its own. */
  children: ReactNode;
}

/** The game, and below it numbers to choose from, or beside it a pad to write them. */
export function AnswerStage({ env, kind, answering, answer, values, used = [], per = 1, children }: AnswerStageProps) {
  const t = useT();
  const { write } = useNumbers(per);
  const { typed, refused, help, give, press, erase, enter } = answering;
  const scene = <div className="nl-scene" dir="ltr">{children}</div>;
  if (kind === 'type') {
    const wanted = answer === null ? '' : typedAs(answer, per);
    const glow = help >= 2 && wanted.startsWith(typed) ? wanted[typed.length] : undefined;
    return (
      <PadStage kind="numbers" pad={<NumberPad comma={per === 10} glow={glow} paused={answer === null || env.paused || env.reveal} onKey={press} onDelete={erase} onEnter={enter} />}>
        {scene}
      </PadStage>
    );
  }
  const stateOf = (value: number): PieceState => {
    if (used.includes(value)) return 'correct';
    if (value === refused) return 'retry';
    if (env.reveal) return value === answer ? 'correct' : 'disabled';
    return help >= 2 && value === answer ? 'hint' : 'idle';
  };
  return (
    <div className="nl-stage">
      {scene}
      <div className="nl-tray" role="group" aria-label={t(S.numbers)} dir="ltr">
        <FitPieces count={values.length} gap={16} max={140}>
          {values.map((value) =>
            kind === 'dice' ? (
              <Tile key={value} label={write(value)} state={stateOf(value)} onPress={(tile) => give(value, tile)}><Die value={value} /></Tile>
            ) : per === 1 ? (
              <NumberTile key={value} value={value} state={stateOf(value)} onPress={(tile) => give(value, tile)} />
            ) : (
              <WordOfNumber key={value} text={write(value)} state={stateOf(value)} onPress={(tile) => give(value, tile)} />
            ),
          )}
        </FitPieces>
      </div>
    </div>
  );
}

/** 0,7 on a tile that looks like the other numbers. */
const WordOfNumber = ({ text, state, onPress }: { text: string; state: PieceState; onPress(tile: HTMLElement): void }) => (
  <Tile className="z1-tile-number" state={state} onPress={onPress}>
    <FitText>{text}</FitText>
  </Tile>
);
