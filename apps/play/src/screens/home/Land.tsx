import { useEffect, useRef, type RefObject } from 'react';
import { Drawing, homeLandSvg, type HomeLand } from '@zero1/art';

/**
 * The layers of the land, and how many pixels each one follows the pointer. The ground on
 * which everything stands keeps still: what is behind it moves one way, what is in front of
 * it the other. Everybody waits for the largest, so they are drawn first. home.css puts one
 * in front of the other.
 */
const LAYERS: { name: string; pieces: HomeLand[]; depth: number }[] = [
  { name: 'meadow', pieces: ['meadow-top', 'meadow'], depth: 0 },
  { name: 'sea', pieces: ['sea'], depth: 8 },
  { name: 'hill-left', pieces: ['hill-left'], depth: 3 },
  { name: 'hill-right', pieces: ['hill-right'], depth: 3 },
  { name: 'cloud-left', pieces: ['cloud'], depth: 11 },
  { name: 'cloud-right', pieces: ['cloud'], depth: 11 },
  { name: 'cloud-far', pieces: ['cloud'], depth: 13 },
  { name: 'sunlight', pieces: ['sunlight'], depth: 16 },
  { name: 'sun', pieces: ['sun'], depth: 16 },
  { name: 'boat', pieces: ['boat'], depth: 7 },
];

/** The world around everything: sky, sea, islands far away, hills and the meadow. `onDrawn` comes when all of it can be seen. */
export function Land({ onDrawn }: { onDrawn(): void }) {
  const missing = useRef(new Set(LAYERS.flatMap(({ name, pieces }) => pieces.map((id) => `${name} ${id}`))));
  return (
    <div className="home-land" aria-hidden>
      {LAYERS.map(({ name, pieces, depth }) => (
        <span key={name} className={`home-layer home-${name}`} data-depth={depth || undefined}>
          {pieces.map((id) => (
            <Drawing
              key={id}
              svg={homeLandSvg(id)}
              onLoad={() => {
                if (missing.current.delete(`${name} ${id}`) && missing.current.size === 0) onDrawn();
              }}
            />
          ))}
        </span>
      ))}
    </div>
  );
}

/** Flowers in front of everything. They never catch a touch. */
export function Foreground() {
  return (
    <div className="home-foreground" aria-hidden>
      <span className="home-layer home-flowers-start" data-depth={-14}>
        <Drawing svg={homeLandSvg('flowers')} />
      </span>
      <span className="home-layer home-flowers-end" data-depth={-14}>
        <Drawing svg={homeLandSvg('flowers')} />
      </span>
    </div>
  );
}

/** Lets the layers follow the mouse a little. Style transitions make it smooth without a loop. */
export function useDepth(root: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const element = root.current;
    if (!active || !element) return;
    const layers = [...element.querySelectorAll<HTMLElement>('[data-depth]')];
    let last = 0;
    const follow = ({ clientX, clientY, pointerType, timeStamp }: PointerEvent) => {
      if (pointerType !== 'mouse' || timeStamp - last < 60) return;
      last = timeStamp;
      const [x, y] = [clientX / innerWidth - 0.5, clientY / innerHeight - 0.5];
      for (const layer of layers) {
        const depth = Number(layer.dataset.depth);
        layer.style.transform = `translate(${(x * depth * 2).toFixed(1)}px, ${(y * depth).toFixed(1)}px)`;
      }
    };
    element.addEventListener('pointermove', follow, { passive: true });
    return () => element.removeEventListener('pointermove', follow);
  }, [root, active]);
}
