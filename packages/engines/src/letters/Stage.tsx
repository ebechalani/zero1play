import type { StageProps } from '@zero1/engine-sdk';
import { Balloons } from './Balloons.tsx';
import { Garden } from './Garden.tsx';
import { Keys } from './Keys.tsx';
import './letters.css';
import './balloons.css';
import './garden.css';
import type { LettersConfig, LettersRound } from './logic.ts';
import { Tiles } from './Tiles.tsx';

/** Four games with words and their letters. */
export function Stage({ round, ...rest }: StageProps<LettersConfig, LettersRound>) {
  switch (round.mode) {
    case 'missing': return round.choices ? <Tiles round={round} {...rest} /> : <Keys round={round} {...rest} />;
    case 'build': return <Tiles round={round} {...rest} />;
    case 'guess': return <Garden round={round} {...rest} />;
    case 'in-word': return <Balloons round={round} {...rest} />;
  }
}
