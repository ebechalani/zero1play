import type { StageProps } from '@zero1/engine-sdk';
import { DiceGame } from './Dice.tsx';
import { Free } from './Free.tsx';
import { Letters } from './Letters.tsx';
import type { TypingConfig, TypingRound } from './logic.ts';
import './pages.css';
import './typing.css';
import { Words } from './Words.tsx';
import { Write } from './Write.tsx';

export function Stage({ round, ...props }: StageProps<TypingConfig, TypingRound>) {
  switch (round.mode) {
    case 'free': return <Free {...props} round={round} />;
    case 'letters': return <Letters {...props} round={round} />;
    case 'words': return <Words {...props} round={round} />;
    case 'dice': return <DiceGame {...props} round={round} />;
    case 'write': return <Write {...props} round={round} />;
  }
}
