import { useMemo, type ComponentProps, type RefObject } from 'react';
import { Drawing, ROOM, roomSvg, WALLPAPERS } from '@zero1/art';
import type { Reward } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { postSvg } from './post-art.ts';
import { glide } from './reactions.ts';
import { K } from './strings.ts';
import { useMore } from './useMore.ts';
import './room.css';

export interface RoomViewProps extends Omit<ComponentProps<'div'>, 'ref'> {
  /** The part that scrolls when the window is narrower than the room. */
  view: RefObject<HTMLDivElement | null>;
  /** The room itself, 1600 by 900 units. */
  scene: RefObject<HTMLDivElement | null>;
  wallpaper: string;
  /** Wallpapers that an administrator added with a picture of their own. */
  papers: Reward[];
}

/**
 * The room as large as the window allows. In a narrow window one looks around in it,
 * in a very wide one the wall goes on at both sides.
 */
export function RoomView({ view, scene, wallpaper, papers, children, ...rest }: RoomViewProps) {
  const { t } = useLocale();
  const { left, right } = useMore(view);
  const look = (direction: 1 | -1) => view.current?.scrollBy({ left: direction * view.current.clientWidth * 0.7, behavior: glide() });
  const own = papers.find(({ id }) => id === wallpaper);
  const svg = useMemo(() => roomSvg(wallpaper), [wallpaper]);
  return (
    <div className="room-window">
      <div className="room-view" ref={view}>
        <div className="room-wide">
          <div className="room-scene" ref={scene} {...rest}>
            <Drawing svg={svg} className="room-side room-side-left" />
            <Drawing svg={svg} className="room-side room-side-right" />
            {own && <RewardPicture reward={own} className="room-side room-paper room-side-left" />}
            {own && <RewardPicture reward={own} className="room-side room-paper room-side-right" />}
            <Drawing svg={svg} className="room-walls" />
            {own && <OwnPaper paper={own} svg={svg} />}
            <Drawing svg={postSvg} className="room-post room-post-left" />
            <Drawing svg={postSvg} className="room-post room-post-right" />
            {children}
          </div>
        </div>
      </div>
      {left && <RoundButton icon="chevron-left" color="white" size="lg" label={t(K.moreLeft)} className="room-look room-look-left" onClick={() => look(-1)} />}
      {right && <RoundButton icon="chevron-right" color="white" size="lg" label={t(K.moreRight)} className="room-look room-look-right" onClick={() => look(1)} />}
    </div>
  );
}

/** An uploaded picture on the wall. The window of the drawn room stays in front of it. */
function OwnPaper({ paper, svg }: { paper: Reward; svg: string }) {
  return (
    <>
      <RewardPicture reward={paper} className="room-paper" />
      <svg width="0" height="0" className="absolute" aria-hidden>
        <clipPath id="room-opening" clipPathUnits="objectBoundingBox">
          <ellipse cx={432 / ROOM.width} cy={236 / ROOM.height} rx={172 / ROOM.width} ry={172 / ROOM.height} />
          <rect x={242 / ROOM.width} y={394 / ROOM.height} width={380 / ROOM.width} height={34 / ROOM.height} rx={17 / ROOM.width} ry={17 / ROOM.height} />
          <rect x="0" y={548 / ROOM.height} width="1" height={1 - 548 / ROOM.height} />
        </clipPath>
      </svg>
      <Drawing svg={svg} className="room-walls" style={{ clipPath: 'url(#room-opening)' }} />
    </>
  );
}

/** The part of a wallpaper's key that the drawings know, or the id of one that somebody uploaded. */
export function paperOf({ id, art, image }: Reward): string {
  const name = art?.replace('wallpaper-', '') ?? '';
  return !image && (WALLPAPERS as readonly string[]).includes(name) ? name : id;
}
