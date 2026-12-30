import type { CSSProperties } from 'react';
import { Drawing, Img, Island, ISLAND_IDS, type IslandId } from '@zero1/art';
import type { World } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import { sealSvg } from './passport-art.ts';

const isBuiltIn = (id: string): id is IslandId => (ISLAND_IDS as string[]).includes(id);

interface StampProps {
  world: World;
  done: number;
  count: number;
  /** Has anybody been there? If not, there is only the place for it. */
  visited: boolean;
  /** Its certificate is won. */
  sealed: boolean;
  className?: string;
}

const AROUND = 2 * Math.PI * 46;

/** The round stamp of a world. Its edge fills up with the finished games. It is a picture: name it beside it or on the button around it. */
export function Stamp({ world, done, count, visited, sealed, className }: StampProps) {
  const { url } = useFileUrl(world.image);
  const share = count > 0 ? Math.min(1, done / count) : 0;
  return (
    <span className={cx('stamp', className)} data-visited={visited || undefined} style={{ '--world': world.palette.primary } as CSSProperties} aria-hidden>
      <svg viewBox="0 0 100 100" className="stamp-edge">
        <circle cx="50" cy="50" r="46" className="stamp-track" />
        {share > 0 && <circle cx="50" cy="50" r="46" className="stamp-done" strokeDasharray={`${share * AROUND} ${AROUND}`} transform="rotate(-90 50 50)" />}
      </svg>
      <span className="stamp-picture">{isBuiltIn(world.id) ? <Island id={world.id} /> : url && <Img src={url} alt="" />}</span>
      {sealed && <Drawing svg={sealSvg} className="stamp-seal" />}
    </span>
  );
}
