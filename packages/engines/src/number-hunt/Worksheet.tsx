import type { ReactNode } from 'react';
import { ExercisePages, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale, useT } from '@zero1/i18n';
import type { GardenRound, NumberHuntConfig } from './logic.ts';
import './paper.css';
import { paperStone } from './shapes.tsx';
import { Label } from './StoneButton.tsx';
import { equationOf, fits } from './stones.ts';
import { S, SIGN_WORDS } from './strings.ts';

/** Millimetres. */
const WIDTH = 150;
const HEIGHT = 80;

/** The same gardens to colour. */
export function Worksheet({ rounds }: WorksheetProps<NumberHuntConfig, GardenRound>) {
  const t = useT();
  return (
    <ExercisePages items={rounds} perPage={2} instruction={t(S.paper)}>
      {(round) => <PaperGarden round={round} />}
    </ExercisePages>
  );
}

function PaperGarden({ round }: { round: GardenRound }) {
  const { t, n } = useLocale();
  const { cols, rows, stones, rule, number } = round;
  const [width, height] = [WIDTH / cols, HEIGHT / rows];
  const letters = Math.min(height * 0.42, (width * 0.7) / Math.max(1.8, ...stones.map(({ sign }) => (sign ? 3.4 : 1.2))));
  const wide = (width / height) * 100;
  return (
    <div className="nh-paper">
      <p>{t(SIGN_WORDS[rule], { n: n(number) })}</p>
      <div dir="ltr" style={{ gridTemplateColumns: `repeat(${cols}, ${width}mm)`, gridAutoRows: `${height}mm`, fontSize: `${letters}mm` }}>
        {stones.map((stone, id) => <PaperStone key={id} id={id} wide={wide} isRight={fits(round, stone)}><Label equation={equationOf(stone)} className="nh-paper-label" /></PaperStone>)}
      </div>
    </div>
  );
}

function PaperStone({ id, wide, isRight, children }: { id: number; wide: number; isRight: boolean; children: ReactNode }) {
  const { answers } = useWorksheet();
  return (
    <span data-right={(answers && isRight) || undefined}>
      <svg viewBox={`0 0 ${wide} 100`} aria-hidden="true"><path d={paperStone(wide, id * 5 + (id >> 2))} /></svg>
      {children}
    </span>
  );
}
