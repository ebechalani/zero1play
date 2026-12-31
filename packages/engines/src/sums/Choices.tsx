import { FitPieces, NumberTile, useMarks, type PieceState, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { S } from './strings.ts';
import { useTyping } from './useTyping.ts';

export interface ChoicesProps {
  env: StageEnv;
  values: readonly number[];
  answer: number;
  /** It was found, and the others step back. */
  isFound: boolean;
  /** Tells whether it was right. */
  onChoose(value: number, tile: HTMLElement | null): void;
}

/** Numbers to choose from, with a finger or with the keys of a keyboard. The second hint leaves two of them. */
export function Choices({ env, values, answer, isFound, onChoose }: ChoicesProps) {
  const t = useT();
  const marks = useMarks(env.speed);
  const isOver = isFound || env.reveal;
  const choose = (value: number, tile: HTMLElement | null) => {
    if (isOver || env.paused) return;
    if (value !== answer) marks.flash(String(value), 'retry');
    onChoose(value, tile);
  };
  useTyping({ lang: env.lang, speed: env.speed, answer: isOver || env.paused ? null : answer, onNumber: (value) => choose(value, null) });
  const decoy = values.find((value) => value !== answer);
  const stateOf = (value: number): PieceState => {
    if (isOver) return value === answer ? 'correct' : 'disabled';
    if (env.hint >= 2) return value === answer || value === decoy ? (marks.of(String(value)) === 'idle' ? 'hint' : marks.of(String(value))) : 'disabled';
    return marks.of(String(value));
  };
  return (
    <div className="sm-choices" role="group" aria-label={t(S.numbers)} dir="ltr">
      <FitPieces count={values.length} gap={16} max={150}>
        {values.map((value) => (
          <NumberTile key={value} value={value} state={stateOf(value)} onPress={(tile) => choose(value, tile)} />
        ))}
      </FitPieces>
    </div>
  );
}
