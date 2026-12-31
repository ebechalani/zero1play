import { useMemo, type CSSProperties } from 'react';
import type { StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { arrangeCrowd } from './layout.ts';
import { Ball, Things } from './Things.tsx';

export interface CrowdProps {
  env: StageEnv;
  number: number;
  pictureId: string | null;
  hasThings: boolean;
  seed: number;
  room: { width: number; height: number };
  /** They stand two by two, or the last digit stands out. */
  isPaired: boolean;
  isLeaving: boolean;
}

/** What waits in front of the doors: so many things on a mat, or a big ball with a number. */
export function Crowd({ env, number, pictureId, hasThings, seed, room, isPaired, isLeaving }: CrowdProps) {
  const { n } = useLocale();
  if (!hasThings) {
    const size = Math.min(room.width * 0.86, room.height * 0.84, 300);
    const digits = n(number);
    return (
      <span className="cmp-roller" data-march data-paired={isPaired || undefined} style={{ width: size, height: size, '--letters': `${size * [0, 0.6, 0.5, 0.38, 0.3][digits.length]}px` } as CSSProperties}>
        <Ball paint="yellow" />
        <b>{digits.slice(0, -1)}<em>{digits.slice(-1)}</em></b>
      </span>
    );
  }
  return <Mat {...{ env, number, pictureId, seed, room, isPaired, isLeaving }} />;
}

function Mat({ env, number, pictureId, seed, room, isPaired, isLeaving }: Omit<CrowdProps, 'hasThings'>) {
  const { n } = useLocale();
  // On a low mat the number stands beside the crowd, so that everybody can be larger.
  const isLow = room.width > room.height * 1.6;
  const badge = Math.max(34, Math.min(70, room.height * 0.18));
  const pad = Math.max(8, Math.min(room.width, room.height) * 0.05);
  const inner = isLow ? { width: room.width - 3 * pad - badge * 1.7, height: room.height - 2 * pad } : { width: room.width - 2 * pad, height: room.height - 2 * pad - badge };
  const { size, anywhere, inPairs, pairs } = useMemo(() => arrangeCrowd(number, inner.width, inner.height, seed), [number, inner.width, inner.height, seed]);
  const lonely = number % 2 === 1 ? new Set([number - 1]) : undefined;
  return (
    <span className="cmp-mat" data-leaving={isLeaving || undefined} data-low={isLow || undefined} style={{ width: room.width, height: room.height, '--badge': `${badge}px`, '--rim': `${pad}px` } as CSSProperties}>
      <b className="cmp-badge" data-shown>{n(number)}</b>
      <span className="cmp-inside">
        {isPaired && pairs.map((pair, i) => <i key={i} className="cmp-pair" style={{ left: pair.x, top: pair.y, width: pair.width, height: pair.height }} />)}
        <Things env={env} spots={isPaired ? inPairs : anywhere} size={size} pictureId={pictureId} paint="coral" alone={isPaired ? lonely : undefined} />
      </span>
    </span>
  );
}
