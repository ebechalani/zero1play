import type { CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { basketLayers, rampFor } from './art.ts';
import './small-basket.css';

/** The basket of the game, small, for pages where somebody prepares it. As wide as its box. */
export function SmallBasket({ color, index, icon }: { color: string; index: number; icon: Resource | undefined }) {
  const ramp = rampFor(color, index);
  const { under, mouth, wall, rim } = basketLayers(1.2, ramp);
  return (
    <span className="small-basket" style={{ '--light': ramp.light } as CSSProperties}>
      {[under, mouth, wall, rim].map((svg, i) => (
        <Drawing key={i} svg={svg} />
      ))}
      {icon && (
        <span>
          <Picture resource={icon} still alt="" />
        </span>
      )}
    </span>
  );
}
