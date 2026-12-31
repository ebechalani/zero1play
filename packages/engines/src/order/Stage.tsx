import { useMemo } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { deal } from './deal.ts';
import type { OrderConfig, OrderRound } from './logic.ts';
import './order.css';
import { PictureStage } from './Pictures.tsx';
import { RowStage } from './Row.tsx';
import { SentenceStage } from './Sentence.tsx';

export function Stage(props: StageProps<OrderConfig, OrderRound>) {
  const { round, env } = props;
  const dealt = useMemo(() => deal(round, env.lang, env.numerals), [round, env.lang, env.numerals]);
  switch (round.mode) {
    case 'sentence':
      return <SentenceStage {...props} round={round} deal={dealt} />;
    case 'story':
    case 'history':
      return <PictureStage {...props} round={round} deal={dealt} />;
    default:
      return <RowStage {...props} round={round} deal={dealt} />;
  }
}
