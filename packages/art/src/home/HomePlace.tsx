import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '../image.tsx';
import './home.css';
import { homePlace, type HomePlaceId } from './drawings.ts';

export interface HomePlaceProps {
  id: HomePlaceId;
  /** Comes alive: somebody points at it, or somebody talks about it. */
  awake?: boolean;
  /** Laid over the picture, for example a portrait in the window of the house. */
  children?: ReactNode;
}

const percent = (share: number) => `${(share * 100).toFixed(3)}%`;

/** A place of the home screen, as wide as `.z1-home` is told to be. It is decoration: put its name next to it and a button around it. */
export function HomePlace({ id, awake = false, children }: HomePlaceProps) {
  const { ratio, pieces } = homePlace(id);
  return (
    <span className="z1-home" data-place={id} data-awake={awake || undefined} style={{ aspectRatio: ratio }}>
      <span className="z1-home-body">
        {pieces.map((piece, i) => {
          /* `left` on purpose: the picture is the same in Arabic, so its pieces must not mirror. */
          const style: CSSProperties = {
            left: percent(piece.x),
            top: percent(piece.y),
            width: percent(piece.w),
            height: percent(piece.h),
            transformOrigin: `${percent(piece.pivot[0])} ${percent(piece.pivot[1])}`,
          };
          return <Drawing key={i} svg={piece.svg} data-piece={piece.name} style={style} />;
        })}
        {children}
      </span>
    </span>
  );
}
