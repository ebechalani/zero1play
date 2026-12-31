import type { Size } from '../shared/useStageSize.ts';

export interface PadPlace {
  side: 'below' | 'beside';
  /** The most that the pad may take. It is often smaller. */
  room: Size;
}

/** Where a pad lies best, so that the game keeps a room that is worth playing in. */
export function placePad({ width, height }: Size, kind: 'keyboard' | 'numbers', share = kind === 'keyboard' ? 0.46 : 0.42): PadPlace {
  // On a phone that lies on its side, a keyboard below would leave a slot for the game.
  const isBeside = kind === 'numbers' ? width > height * 1.05 : height < 330 && width > height * 1.8;
  if (!isBeside) return { side: 'below', room: { width, height: height * (kind === 'keyboard' && height > width ? Math.max(share, 0.5) : share) } };
  return { side: 'beside', room: { width: kind === 'numbers' ? Math.min(width * 0.36, height * 0.8) : width * 0.58, height } };
}
