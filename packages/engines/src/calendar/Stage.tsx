import type { StageProps } from '@zero1/engine-sdk';
import './calendar.css';
import { Count } from './Count.tsx';
import { Find } from './Find.tsx';
import type { CalendarConfig } from './logic.ts';
import { Order } from './Order.tsx';
import type { CalendarRound } from './rounds.ts';
import './ring.css';
import { Steps } from './Steps.tsx';

export function Stage({ round, ...rest }: StageProps<CalendarConfig, CalendarRound>) {
  switch (round.mode) {
    case 'find': return <Find round={round} {...rest} />;
    case 'count': return <Count round={round} {...rest} />;
    case 'order': return <Order round={round} {...rest} />;
    case 'steps': return <Steps round={round} {...rest} />;
  }
}
