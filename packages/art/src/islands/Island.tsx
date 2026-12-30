import type { CSSProperties } from 'react';
import { Drawing } from '../image.tsx';
import { islandParts, islandSvg, wholeIslandSvg, type IslandId } from './index.ts';
import './islands.css';
import { islandMistSvg } from './mist.ts';

export interface IslandProps {
  id: IslandId;
  /** Set the width here; the height follows. */
  className?: string;
  /** Not discovered yet: the island rests in mist behind a padlock. */
  locked?: boolean;
  /** Nothing moves. For small places: it is one picture instead of three or four. */
  still?: boolean;
}

const percent = (share: number) => `${(share * 100).toFixed(3)}%`;

/** One world of the map. It is decoration: put the name of the world next to it or on the button around it. */
export function Island({ id, className, locked = false, still = false }: IslandProps) {
  return (
    <span className={className ? `z1-island ${className}` : 'z1-island'} data-locked={locked || undefined}>
      <Drawing svg={still ? wholeIslandSvg(id) : islandSvg(id)} className="z1-island-still" />
      {(still ? [] : islandParts(id)).map((part, i) => {
        /* Rings that rise one after the other share a rhythm, or they would cross. All else is out of step. */
        const delay = part.motion === 'puff' ? 0.3 * i - 2.5 : -1.7 * i;
        /* `left` on purpose: the picture is the same in Arabic, so its parts must not mirror. */
        const style: CSSProperties & Record<`--${string}`, string> = {
          left: percent(part.x),
          top: percent(part.y),
          width: percent(part.w),
          height: percent(part.h),
          transformOrigin: `${percent(part.pivot[0])} ${percent(part.pivot[1])}`,
          '--z1-delay': `${delay.toFixed(1)}s`,
        };
        return <Drawing key={i} svg={part.svg} className="z1-island-part" data-motion-kind={part.motion} style={style} />;
      })}
      {locked && <Drawing svg={islandMistSvg()} className="z1-island-still" />}
    </span>
  );
}
