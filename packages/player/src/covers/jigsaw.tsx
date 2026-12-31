import { useId, type CSSProperties, type ReactNode } from 'react';
import { useLibrary } from '@zero1/engine-sdk';
import { PuzzlePicture } from '@zero1/engines/jigsaw/PuzzlePicture.tsx';
import { cutPicture, outline, tileOutline } from '@zero1/engines/jigsaw/shapes.ts';
import { Scene, type EngineCover } from './parts.tsx';

/** Three pieces in two rows, each a square of 40. */
const GRID = { cols: 3, rows: 2 };
const PIECES = [0, 1, 2, 3, 4, 5];
const [WIDTH, HEIGHT] = [GRID.cols * 40, GRID.rows * 40];
const SEED = 11;
const CUT = cutPicture(SEED, GRID);
const FULL: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' };

const Paths = ({ pieces, shape, ...look }: { pieces: number[]; shape(piece: number): string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; transform?: string }) => (
  <g {...look}>
    {pieces.map((piece) => (
      <path key={piece} d={shape(piece)} transform={`translate(${(piece % 3) * 40} ${Math.floor(piece / 3) * 40})`} />
    ))}
  </g>
);
const Layer = ({ children }: { children: ReactNode }) => (
  <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={FULL}>
    {children}
  </svg>
);

/** Some pieces of the picture, each at its place, thick like a toy: shadow, picture, and light from the upper left. */
function Part({ pieces, shape, picture, move, numbers }: { pieces: number[]; shape(piece: number): string; picture: ReactNode; move?: string; numbers?: boolean }) {
  const id = useId();
  return (
    <span style={{ ...FULL, transform: move }}>
      <Layer>
        <Paths pieces={pieces} shape={shape} fill="#321670" opacity={0.32} transform={move ? 'translate(1.5 4)' : 'translate(0.5 1.5)'} />
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          {pieces.map((piece) => (
            <path key={piece} d={shape(piece)} transform={`scale(${1 / WIDTH} ${1 / HEIGHT}) translate(${(piece % 3) * 40} ${Math.floor(piece / 3) * 40})`} />
          ))}
        </clipPath>
      </Layer>
      <span style={{ ...FULL, clipPath: `url(#${id})` }}>
        {picture}
        <Layer>
          <Paths pieces={pieces} shape={shape} fill="none" stroke="#321670" strokeWidth={3} opacity={0.24} transform="translate(-0.8 -0.8)" />
          <Paths pieces={pieces} shape={shape} fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.75} transform="translate(0.8 0.8)" />
        </Layer>
      </span>
      {numbers && (
        <Layer>
          <Paths pieces={pieces} shape={() => 'M9 3.5a6 6 0 1 0 0.01 0Z'} fill="#fff" opacity={0.94} />
          {pieces.map((piece) => (
            <text key={piece} x={(piece % 3) * 40 + 9} y={Math.floor(piece / 3) * 40 + 12.6} textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--color-ink)">
              {piece + 1}
            </text>
          ))}
        </Layer>
      )}
    </span>
  );
}

const Star = ({ x, y, size, color }: { x: number; y: number; size: number; color: string }) => (
  <path d="M0 -5Q1 -1 5 0Q1 1 0 5Q-1 1 -5 0Q-1 -1 0 -5Z" fill={color} transform={`translate(${x} ${y}) scale(${size})`} />
);

/** The first picture of the game itself: a piece is on its way into the frame, or a tile into the empty place. */
export const cover: EngineCover = {
  icon: 'jigsaw',
  Cover: ({ config }) => {
    const library = useLibrary();
    const items: string[] = Array.isArray(config.items) ? config.items : [];
    const resource = items.map((id) => library.resource(id)).find((found) => found?.image);
    const isSlide = config.mode === 'slide';
    const shape = (piece: number) => (isSlide ? tileOutline(40, 40) : outline(CUT, piece, 40, 40));
    // Pieces: one is still in the air. Tiles: the last place is empty, and the tile above it is sliding down.
    const moving = 2;
    const resting = PIECES.filter((piece) => piece !== moving && !(isSlide && piece === 5));
    const picture = <PuzzlePicture resource={resource} seed={SEED} aspect={WIDTH / HEIGHT} />;
    return (
      <>
        <Scene>
          <Star x={12} y={17} size={1.1} color="#fff" />
          <Star x={109} y={20} size={0.8} color="#FFE08A" />
          <Star x={11} y={58} size={0.7} color="#FFE08A" />
        </Scene>
        <span style={{ position: 'relative', width: '66cqw', height: '44cqw' }}>
          <span
            style={{
              position: 'absolute', inset: '-3cqw', borderRadius: '4cqw',
              background: 'linear-gradient(145deg, var(--color-wood-light), var(--color-wood) 40%, var(--color-wood-deep))',
              boxShadow: 'inset 0.5cqw 0.6cqw 0.4cqw rgb(255 255 255 / 0.7), 0 1.2cqw 0 var(--color-wood-shade), 0 3cqw 5cqw rgb(71 36 158 / 0.3)',
            }}
          />
          <span style={{ ...FULL, borderRadius: '1.2cqw', background: '#efe9fb', boxShadow: 'inset 0.6cqw 1cqw 1.6cqw rgb(71 36 158 / 0.35)' }} />
          <Part pieces={resting} shape={shape} picture={picture} numbers={isSlide && config.numbers !== false} />
          <Part pieces={[moving]} shape={shape} picture={picture} numbers={isSlide && config.numbers !== false} move={isSlide ? 'translateY(24%)' : 'translate(9%, -7%) rotate(5deg)'} />
        </span>
      </>
    );
  },
};
