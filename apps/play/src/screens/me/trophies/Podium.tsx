import type { ReactNode, Ref } from 'react';
import { Drawing } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Plate } from '@zero1/ui';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { AwaitedPicture } from '../room/Awaited.tsx';
import type { RewardState } from '../room/useRewards.ts';
import { garlandSvg, podiumSvg, raysSvg } from './podium-art.ts';

interface PodiumProps {
  /** What stands on it. */
  state: RewardState | undefined;
  /** The picture that hops. */
  ref: Ref<HTMLButtonElement>;
  onTouch(): void;
  /** The companion, and what it tells about it. */
  children: ReactNode;
}

/** One trophy in the light, with its name on the stage. */
export function Podium({ state, ref, onTouch, children }: PodiumProps) {
  const { t } = useLocale();
  return (
    <div className="podium-corner">
      <Drawing svg={garlandSvg} className="podium-garland" />
      <div className="podium-place">
        <div className="podium">
          {state?.earned && <Drawing svg={raysSvg} className="podium-rays" />}
          <Drawing svg={podiumSvg} className="podium-stage" />
          {state && (
            <>
              <button type="button" className="podium-trophy" ref={ref} aria-label={t(state.reward.name)} onClick={onTouch}>
                {state.earned ? <RewardPicture reward={state.reward} /> : <AwaitedPicture state={state} />}
              </button>
              <Plate size="md" color={state.earned ? 'yellow' : 'white'} className="podium-name">
                {t(state.reward.name)}
              </Plate>
            </>
          )}
        </div>
      </div>
      <div className="podium-guide">{children}</div>
    </div>
  );
}
