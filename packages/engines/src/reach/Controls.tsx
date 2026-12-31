import type { StageApi } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { S } from './strings.ts';

interface ControlsProps {
  size: 'md' | 'lg';
  api: Pick<StageApi, 'sfx'>;
  isPaused: boolean;
  /** There is something to take back. */
  canGoBack: boolean;
  /** One step back is the best idea now. */
  glows: boolean;
  onBack(): void;
  onAgain(): void;
}

/** "One step back" and "from the beginning". They are always there. */
export function Controls({ size, api, isPaused, canGoBack, glows, onBack, onAgain }: ControlsProps) {
  const t = useT();
  const press = (act: () => void) => () => {
    if (isPaused) return;
    // Nothing is lost by trying.
    if (!canGoBack) return api.sfx('bump');
    act();
  };
  return (
    <div className="rc-controls" data-idle={!canGoBack || undefined}>
      <span data-glow={glows || undefined}>
        <RoundButton size={size} icon="undo" label={t(S.back)} color="yellow" sound={null} aria-disabled={!canGoBack || undefined} onClick={press(onBack)} />
      </span>
      <span>
        <RoundButton size={size} icon="restart" label={t(S.again)} color="white" sound={null} aria-disabled={!canGoBack || undefined} onClick={press(onAgain)} />
      </span>
    </div>
  );
}
