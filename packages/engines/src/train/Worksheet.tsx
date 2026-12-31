import type { CSSProperties } from 'react';
import { AnswerBox, ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Load } from './loads.ts';
import type { TrainConfig, TrainRound } from './logic.ts';
import { LOCO, TALL } from './plan.ts';
import { PAPER } from './strings.ts';
import './train.css';
import { Locomotive, Wagon } from './Wagon.tsx';

/** Millimetres: the room for a train, and the largest wagon. */
const WIDTH = 164;
const LARGEST = { train: 34, choice: { oneRow: 27, twoRows: 20 } };

/** A train to cover, and below it the wagons that get the number of their place. */
export function Worksheet({ config, rounds, env }: WorksheetProps<TrainConfig, TrainRound>) {
  const { t, n } = useLocale();
  const wagon = (id: string, { shed }: TrainRound) => <Wagon {...(config.wagons === 'pictures' ? { resource: env.resource(id) } : { load: id as Load })} paint={shed.indexOf(id)} />;
  return (
    <ExercisePages items={rounds} perPage={2} instruction={t(PAPER.todo, { a: n(1), b: n(2), c: n(3) })}>
      {(round) => {
        const { train, steps } = round;
        // Whoever was only seen on the screen belongs into the shed on paper as well.
        const shed = [...round.shed, ...steps.map(({ clue }) => train[clue])];
        const paper = { ...round, shed };
        const isLong = shed.length > 6;
        const cols = isLong ? Math.ceil(shed.length / 2) : shed.length;
        const size = (unit: number) => ({ '--u': `${unit}mm`, '--tall': TALL }) as CSSProperties;
        return (
          <div className="train-paper">
            <div className="train-paper-train" style={size(Math.min(LARGEST.train, WIDTH / (train.length * 1.03 + LOCO)))}>
              <Locomotive />
              {train.map((id) => (
                <span key={id}>{wagon(id, paper)}</span>
              ))}
            </div>
            <p className="train-paper-cover">{t(PAPER.cover)}</p>
            <div className="train-paper-shed" style={{ ...size(Math.min(isLong ? LARGEST.choice.twoRows : LARGEST.choice.oneRow, WIDTH / cols - 4)), gridTemplateColumns: `repeat(${cols}, max-content)` }}>
              {shed.map((id) => (
                <span key={id}>
                  {wagon(id, paper)}
                  <AnswerBox size={isLong ? 9.5 : 11}>{train.includes(id) && <b>{n(train.indexOf(id) + 1)}</b>}</AnswerBox>
                </span>
              ))}
            </div>
          </div>
        );
      }}
    </ExercisePages>
  );
}
