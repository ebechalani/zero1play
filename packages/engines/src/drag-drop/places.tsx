// Where pictures belong: hollows in soft wood. One board has a hollow for every shadow, a
// capsule has one beside a picture, and below a frame with a hollow hangs a name tag.
import type { CSSProperties, ReactNode } from 'react';
import type { Resource } from '@zero1/core';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { DropTarget, FitText, Picture, Tile, useIsAsking, useTargetView, type Grid, type Size } from '@zero1/engine-sdk';
import { LIP, type Inside, type Text } from './shapes.ts';

/* ---------- Hollows ---------- */

/** Radii from the upper left corner on, clockwise, measured in the shorter side of a piece. */
type Corners = readonly [number, number, number, number];
/** As round as a tile. */
const TILE = 0.26;
/** As round as the end of a One. */
const END = 0.42;
const TILE_CORNERS: Corners = [TILE, TILE, TILE, TILE];

/** Length of the outline, measured in its pattern of One and Zero, so that no seam can be seen. */
const OUTLINE = 17 * 4.3;

function outline({ width, height }: Size, corners: Corners): string {
  const [a, b, c, d] = corners.map((share) => share * Math.min(width, height));
  return `M${a} 0H${width - b}A${b} ${b} 0 0 1 ${width} ${b}V${height - c}A${c} ${c} 0 0 1 ${width - c} ${height}H${d}A${d} ${d} 0 0 1 0 ${height - d}V${a}A${a} ${a} 0 0 1 ${a} 0Z`;
}

const rounded = (corners: Corners): CSSProperties => ({ borderRadius: corners.map((share) => `calc(var(--s) * ${share})`).join(' ') });

interface HollowProps {
  /** Id of the target around it. */
  id: string;
  /** That of a piece. */
  size: Size;
  corners?: Corners;
  hint: boolean;
  children: ReactNode;
}

/** A hollow of the size of a piece. As long as it is empty it has an outline of Ones and Zeros. */
function Hollow({ id, size, corners = TILE_CORNERS, hint, children }: HollowProps) {
  const isReady = useTargetView(id) !== 'idle';
  const isAsking = useIsAsking();
  const d = outline(size, corners);
  return (
    <span className="dd-hollow" style={rounded(corners)}>
      <svg className="dd-line" aria-hidden>
        <path d={d} pathLength={OUTLINE} />
        <path d={d} />
      </svg>
      {children}
      {hint ? <Icon name="hint" className="dd-sign" /> : isAsking && isReady && <Icon name="arrow-down" className="dd-sign" />}
    </span>
  );
}

interface DrawnProps {
  resource: Resource | undefined;
  /** Leaves room for a name below the picture, and writes it when the picture is not a shadow. */
  named: boolean;
  silhouette?: boolean;
}

/** A picture in a hollow, without a tile. A shadow and its picture have the same box, so that one covers the other. */
function Drawn({ resource, named, silhouette }: DrawnProps) {
  const { t } = useLocale();
  return (
    <span className="dd-drawn" data-shadow={silhouette || undefined}>
      <Picture resource={resource} silhouette={silhouette} alt={named && !silhouette ? '' : undefined} />
      {named && (silhouette ? <i className="dd-name" /> : <FitText className="dd-name">{t(resource?.name)}</FitText>)}
    </span>
  );
}

/** A piece that has found its place. Its tile was only for the way and melts away. */
export const Settled = ({ resource, named }: Pick<DrawnProps, 'resource' | 'named'>) => (
  <span className="dd-settled">
    <Tile className="dd-ghost" />
    <Drawn resource={resource} named={named} />
  </span>
);

/* ---------- Places ---------- */


interface PlaceProps {
  id: string;
  /** Number of the place, from 0. */
  order: number;
  /** What a screen reader calls it. */
  label: string;
  accepts(pieceId: string): boolean;
  /** Where a piece waits that was brought with keys: 0 is the upper edge, 1 the lower one. In the middle it would cover what it has to be compared with. */
  waitAt: number;
  /** What belongs here is the shadow, the partner or the name of this. */
  resource: Resource | undefined;
  /** Names are written below pictures. */
  named: boolean;
  /** A hint says: here. */
  hint: boolean;
  /** A hint says: not here. */
  quiet: boolean;
  /** The piece that has found its place, or null. */
  children: ReactNode;
}

interface BodyProps {
  /** Size of a piece. */
  tile: Size;
  lying: boolean;
}

const target = ({ id, order, label, accepts, waitAt, hint, quiet, children }: PlaceProps) => ({
  id, label, accepts, waitAt,
  style: { '--i': order } as CSSProperties,
  'data-hint': hint || undefined,
  'data-quiet': quiet || undefined,
  'data-found': children !== null || undefined,
});

/** A hollow with a shadow on its ground. */
export const ShadowPlace = ({ tile, ...place }: PlaceProps & Pick<BodyProps, 'tile'>) => (
  <DropTarget {...target(place)} className="dd-place">
    <Hollow id={place.id} size={tile} hint={place.hint}>
      <Drawn resource={place.resource} named={place.named} silhouette />
      {place.children}
    </Hollow>
  </DropTarget>
);

/** A picture with an empty hollow docked to it. With its partner the two become one capsule. */
export function PairPlace({ tile, lying, ...place }: PlaceProps & BodyProps) {
  const { dir } = useLocale();
  const [left, right, above, below]: Corners[] = [
    [END, TILE, TILE, END],
    [TILE, END, END, TILE],
    [END, END, TILE, TILE],
    [TILE, TILE, END, END],
  ];
  const [seat, hollow] = !lying ? [above, below] : dir === 'ltr' ? [left, right] : [right, left];
  return (
    <DropTarget {...target(place)} waitAt={lying ? place.waitAt : 0.8} className="dd-place dd-capsule" data-lying={lying || undefined}>
      <span className="dd-seat" style={rounded(seat)}>
        <Drawn resource={place.resource} named={place.named} />
      </span>
      <Hollow id={place.id} size={tile} corners={hollow} hint={place.hint}>
        {place.children}
      </Hollow>
      <i className="dd-one" />
      <span className="dd-joint">
        <Icon name="heart-outline" />
        {place.children && <Icon name="heart" className="dd-heart" />}
      </span>
    </DropTarget>
  );
}

/** A frame with a hollow, and a tag with a word that hangs from it. */
export function WordPlace({ tile, lying, ...place }: PlaceProps & BodyProps) {
  const { t } = useLocale();
  return (
    <DropTarget {...target(place)} waitAt={lying ? place.waitAt : 0.3} className="dd-place dd-framed" data-lying={lying || undefined}>
      <span className="dd-frame">
        <Hollow id={place.id} size={tile} hint={place.hint}>
          {place.children}
        </Hollow>
      </span>
      <span className="dd-tag">
        <span>
          <FitText>{t(place.resource?.name)}</FitText>
        </span>
      </span>
    </DropTarget>
  );
}

/* ---------- Bodies ---------- */

const px = (value: number) => `${value}px`;

/** Tells names and words how big they are. */
export const lettersOf = (text: Text | undefined) => ({ ...(text && { '--text-w': px(text.width), '--text-h': px(text.height), '--letters': px(text.letters) }) }) as CSSProperties;

/** Tells everything inside a place how big it is. */
export const sizesOf = ({ tile, rim, tag, text }: Inside) =>
  ({
    '--piece-w': px(tile.width), '--piece-h': px(tile.height), '--rim': px(rim), '--lip': px(rim * LIP),
    ...(tag && { '--tag-w': px(tag.width), '--tag-h': px(tag.height) }),
    ...lettersOf(text),
  }) as CSSProperties;

/** The board with all hollows. */
export function Board({ grid: { cols, rows, gap }, inside, children }: { grid: Grid; inside: Inside; children: ReactNode }) {
  const { tile, rim } = inside;
  const size = { width: cols * tile.width + (cols + 1) * rim, height: rows * tile.height + (rows + 1) * rim };
  return (
    <div className="dd-board" style={{ ...sizesOf(inside), '--gap': px(gap), ...size } as CSSProperties}>
      {children}
    </div>
  );
}
