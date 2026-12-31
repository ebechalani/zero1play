import type { Expression } from '@zero1/core';
import { CharacterView, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { cx, RoundButton } from '@zero1/ui';
import { InstrumentPicture } from '../kit/music/index.ts';
import { S } from './strings.ts';

interface FriendProps {
  env: Pick<StageEnv, 'friend'>;
  expression: Expression;
  /** It is the turn of the friend, who hops with the music. */
  isPlaying: boolean;
  onAgain(): void;
  canAsk: boolean;
  /** With a small drum in front of it, which bounces when this number goes up. */
  beats?: number;
  className?: string;
}

/** Plays first, and plays again when somebody touches it or its button. */
export function Friend({ env, expression, isPlaying, onAgain, canAsk, beats, className }: FriendProps) {
  const t = useT();
  return (
    <div className={cx('mu-friend', className)} data-playing={isPlaying || undefined}>
      <div className="mu-friend-body" onClick={() => canAsk && onAgain()}>
        <CharacterView id={env.friend} expression={expression} />
        {beats !== undefined && (
          <span key={beats} className="mu-small-drum" data-hit={beats > 0 || undefined}>
            <InstrumentPicture name="handdrum" />
          </span>
        )}
      </div>
      <RoundButton icon="sound" color="yellow" label={t(S.again)} sound={null} onClick={() => canAsk && onAgain()} />
    </div>
  );
}
