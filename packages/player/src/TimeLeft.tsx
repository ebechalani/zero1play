import { useEffect, useState } from 'react';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import type { Game } from './session.ts';
import { SECONDS_LEFT } from './texts.ts';

/** A calm timer: a bar that gets shorter. It does not tick, blink or turn red. */
export function TimeLeft({ game }: { game: Game }) {
  const { tn } = useLocale();
  const [total] = useState(() => game.timeLeft());
  const [left, setLeft] = useState(total);
  useEffect(() => {
    if (total === null) return;
    const timer = setInterval(() => {
      game.checkTime();
      setLeft(game.timeLeft());
    }, 500);
    return () => clearInterval(timer);
  }, [game, total]);
  if (total === null || left === null) return null;
  return (
    <div className="zp-time" role="timer" aria-label={tn(SECONDS_LEFT, Math.ceil(left / 1000))}>
      <Icon name="timer" />
      <span className="zp-time-bar">
        <span style={{ transform: `scaleX(${total > 0 ? left / total : 0})` }} />
      </span>
    </div>
  );
}
