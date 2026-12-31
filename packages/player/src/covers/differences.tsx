import type { CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { SceneBackdrop, useLibrary } from '@zero1/engine-sdk';
import { GLASS } from '@zero1/engines/differences/drawings.ts';
import { floatsIn, guestsOf } from '@zero1/engines/differences/scene.ts';
import type { CoverProps, EngineCover } from './parts.tsx';

const FRAME: CSSProperties = {
  display: 'flex',
  gap: '3cqw',
  padding: '2.6cqw 2.6cqw 3.6cqw',
  borderRadius: '7cqw',
  background: 'linear-gradient(150deg, var(--color-purple-light), var(--color-purple) 45%, var(--color-purple-deep))',
  boxShadow: 'inset 0 0.5cqw 0.4cqw rgb(255 255 255 / 0.55), 0 1.6cqw 0 var(--color-purple-shade), 0 4cqw 5cqw -1cqw rgb(40 20 100 / 0.45)',
};
const WINDOW: CSSProperties = { position: 'relative', overflow: 'hidden', borderRadius: '4.6cqw', boxShadow: '0 0 0 0.5cqw rgb(71 36 158 / 0.55)' };

/** A thing in one of the windows: its middle, its feet and its size, in shares of the cover. */
interface Standing {
  what: Resource | undefined;
  x: number;
  y: number;
  size: number;
}

/** Two windows with one small difference, or a glass over one of the things. */
function Cover({ config, pictures: all, show }: CoverProps) {
  const place = useLibrary().resource((config.places as string[] | undefined)?.[0] ?? '');
  const pictures = guestsOf(all, place);
  const sky = pictures.filter((picture) => floatsIn(picture, place));
  const [a, b, c] = pictures.filter((picture) => !sky.includes(picture)).concat(sky.slice(1), pictures);
  const flying = sky[0] ?? pictures.at(-1);
  const put = (key: string, { what, x, y, size }: Standing) => (
    <span key={key} style={{ position: 'absolute', left: `${x - size / 2}cqw`, top: `${y - size}cqw`, width: `${size}cqw`, height: `${size}cqw` }}>
      {show(what)}
    </span>
  );
  const window = (width: number, things: Standing[]) => (
    <SceneBackdrop resource={place} style={{ ...WINDOW, width: `${width}cqw`, height: '43cqw' }}>
      {things.map((thing, i) => put(`${i}`, thing))}
    </SceneBackdrop>
  );
  if (config.mode === 'detail') {
    return (
      <span style={{ ...FRAME, position: 'relative' }}>
        {window(66, [{ what: flying, x: 15, y: 19, size: 14 }, { what: b, x: 12, y: 40, size: 17 }, { what: a, x: 38, y: 38, size: 27 }, { what: c, x: 58, y: 41, size: 15 }])}
        <Drawing svg={GLASS} style={{ position: 'absolute', maxWidth: 'none', left: '19cqw', top: '4cqw', width: '56cqw', height: '56cqw' }} />
      </span>
    );
  }
  const same = { what: a, x: 11, y: 40, size: 19 };
  return (
    <span style={FRAME}>
      {window(38, [{ what: flying, x: 23, y: 18, size: 14 }, same, { what: b, x: 28, y: 37, size: 16 }])}
      {window(38, [{ what: flying, x: 23, y: 18, size: 14 }, same, { what: c, x: 28, y: 37, size: 16 }])}
    </span>
  );
}

export const cover: EngineCover = { icon: 'differences', Cover };
