import type { StageProps } from '@zero1/engine-sdk';
import { Dealing } from './Dealing.tsx';
import { HowMany } from './HowMany.tsx';
import type { ShareConfig, ShareRound } from './logic.ts';
import './share.css';

export const Stage = (props: StageProps<ShareConfig, ShareRound>) => (props.round.mode === 'deal' ? <Dealing {...props} /> : <HowMany {...props} />);
