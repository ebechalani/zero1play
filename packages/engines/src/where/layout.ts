// Where everything stands in a little world. The stage, the small pictures on the answers and the
// worksheet all ask here, so they always agree. The floor line is y = 0, up is negative.
import { placeOf, placesOf, type MarkId, type PlaceId, type Relation, type World } from './places.ts';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** What lies above what. Behind and in front of things, and between their back and their front. */
export const LAYER = { behind: 1, back: 2, inside: 3, front: 4, near: 5 } as const;

/** A square for a picture that stands at x, with its feet at y. */
interface Stand {
  x: number;
  y: number;
  size: number;
  layer: number;
  /** Where a finger may let go. Left out: around the picture. */
  hit?: [left: number, top: number, right: number, bottom: number];
}
interface Shape {
  /** Half of the width, and the height, of what can be seen. */
  half: number;
  height: number;
  /** What nobody can look through, for whatever hides behind it. */
  solid: [left: number, top: number, right: number, bottom: number];
  spots: Partial<Record<Relation, Stand>>;
}

const { behind, inside, near } = LAYER;

/** Whatever hides peeks out at the right. A mirrored world has it at the left. */
export const SHAPES: Record<MarkId, Shape> = {
  table: {
    half: 104, height: 130, solid: [-100, -124, 100, -74],
    spots: {
      on: { x: -44, y: -106, size: 92, layer: near, hit: [-104, -214, 4, -100] },
      behind: { x: 50, y: -92, size: 100, layer: behind, hit: [8, -204, 108, -98] },
      under: { x: 0, y: -8, size: 72, layer: inside, hit: [-82, -92, 82, -6] },
      front: { x: -30, y: 52, size: 108, layer: near, hit: [-92, 2, 84, 62] },
      beside: { x: 156, y: 6, size: 90, layer: near },
    },
  },
  chair: {
    half: 64, height: 196, solid: [-58, -196, 58, -78],
    spots: {
      on: { x: -2, y: -92, size: 88, layer: near, hit: [-64, -176, 64, -94] },
      behind: { x: 26, y: -160, size: 96, layer: behind, hit: [-50, -276, 78, -184] },
      under: { x: 0, y: -6, size: 66, layer: inside, hit: [-62, -86, 62, -8] },
      front: { x: -18, y: 54, size: 106, layer: near, hit: [-76, 0, 70, 64] },
      beside: { x: 118, y: 6, size: 90, layer: near },
    },
  },
  bed: {
    half: 116, height: 158, solid: [-112, -108, 112, -60],
    spots: {
      on: { x: -10, y: -84, size: 88, layer: near, hit: [-66, -188, 36, -84] },
      behind: { x: 58, y: -62, size: 100, layer: behind, hit: [40, -186, 124, -92] },
      under: { x: 0, y: -6, size: 62, layer: inside, hit: [-98, -76, 98, -6] },
      front: { x: -34, y: 54, size: 106, layer: near, hit: [-96, 2, 88, 64] },
      beside: { x: 168, y: 6, size: 90, layer: near },
    },
  },
  cupboard: {
    half: 112, height: 200, solid: [-104, -196, 104, -68],
    spots: {
      on: { x: 0, y: -188, size: 84, layer: near, hit: [-78, -278, 78, -190] },
      in: { x: 0, y: -78, size: 88, layer: inside, hit: [-66, -180, 66, -80] },
      under: { x: 0, y: -4, size: 60, layer: inside, hit: [-66, -70, 66, -8] },
      behind: { x: 108, y: -40, size: 100, layer: behind, hit: [76, -170, 160, -24] },
      front: { x: -26, y: 54, size: 104, layer: near, hit: [-86, 0, 80, 64] },
      beside: { x: 196, y: 6, size: 90, layer: near, hit: [164, -84, 244, 14] },
    },
  },
  box: {
    half: 78, height: 118, solid: [-72, -112, 72, 0],
    spots: {
      in: { x: 0, y: -50, size: 104, layer: inside, hit: [-70, -160, 56, -22] },
      behind: { x: 80, y: -26, size: 96, layer: behind, hit: [62, -132, 130, -14] },
      front: { x: -26, y: 54, size: 104, layer: near, hit: [-86, 0, 80, 64] },
      beside: { x: 176, y: 6, size: 90, layer: near, hit: [138, -84, 224, 14] },
    },
  },
  basket: {
    half: 80, height: 110, solid: [-74, -104, 74, 0],
    spots: {
      in: { x: 0, y: -44, size: 104, layer: inside, hit: [-70, -154, 56, -22] },
      behind: { x: 82, y: -26, size: 96, layer: behind, hit: [64, -132, 132, -14] },
      front: { x: -26, y: 54, size: 104, layer: near, hit: [-86, 0, 80, 64] },
      beside: { x: 178, y: 6, size: 90, layer: near, hit: [140, -84, 226, 14] },
    },
  },
  house: {
    half: 104, height: 196, solid: [-90, -196, 90, 0],
    spots: {
      on: { x: 0, y: -182, size: 82, layer: near, hit: [-72, -270, 72, -168] },
      in: { x: 0, y: -10, size: 82, layer: inside, hit: [-60, -118, 60, -12] },
      behind: { x: 96, y: -26, size: 96, layer: behind, hit: [74, -140, 146, -16] },
      front: { x: -62, y: 54, size: 104, layer: near, hit: [-112, 0, 84, 64] },
      beside: { x: 192, y: 6, size: 90, layer: near, hit: [154, -84, 238, 14] },
    },
  },
  tree: {
    half: 98, height: 264, solid: [-26, -264, 26, 0],
    spots: {
      under: { x: -62, y: -4, size: 76, layer: near, hit: [-104, -92, -28, -4] },
      behind: { x: 30, y: -24, size: 94, layer: behind, hit: [2, -122, 90, -10] },
      front: { x: -12, y: 54, size: 106, layer: near, hit: [-78, 0, 72, 64] },
      beside: { x: 152, y: 6, size: 90, layer: near, hit: [112, -88, 200, 12] },
    },
  },
};

/** A person takes this much room, and these are the spots around one. */
export const PERSON = {
  half: 66, height: 178, solid: [-40, -178, 40, 0] as Shape['solid'],
  spots: {
    /** At the right hand side of the picture. */
    beside: { x: 122, y: 4, size: 92, layer: near, hit: [76, -100, 172, 10] },
    behind: { x: 42, y: -24, size: 92, layer: behind, hit: [4, -190, 74, -30] },
    front: { x: 0, y: 58, size: 92, layer: near, hit: [-74, -22, 70, 66] },
  } satisfies Record<string, Stand>,
};

/** With company everything is a little smaller, so that a phone can show it. */
const PAIR = { scale: 0.86, gap: 98 };
const FLANKS = { scale: 0.84, person: 0.86, gap: 8 };
/** Between the outermost thing and the edge of the picture. */
const EDGE = 14;
/** The rug ends here, and nobody should see it cut off. */
const FLOOR = 62;

export interface Standing {
  /** Index in `world.marks`, or the person. */
  id: MarkId | 'me';
  x: number;
  scale: number;
  mirrored: boolean;
}
export interface Spot {
  place: PlaceId;
  layer: number;
  /** The square of the picture. */
  box: Rect;
  hit: Rect;
}
export interface Layout {
  /** What must be seen: everything that stands here, and every spot. */
  view: Rect;
  marks: Standing[];
  person: Standing | null;
  spots: Spot[];
}

const rect = (left: number, top: number, right: number, bottom: number): Rect => ({ x: left, y: top, width: right - left, height: bottom - top });
/** Moves something of a mark into the world. Its places are drawn for the right-hand side. */
function placed([left, top, right, bottom]: readonly [number, number, number, number], { x, scale, mirrored }: Standing): Rect {
  const [a, b] = mirrored ? [-right, -left] : [left, right];
  return rect(x + a * scale, top * scale, x + b * scale, bottom * scale);
}
/** The feet of a picture are a little above its lower edge. */
const FEET = 0.05;
const boxOf = ({ x, y, size }: Stand) => [x - size / 2, y - size * (1 - FEET), x + size / 2, y + size * FEET] as const;

function spotOf(place: PlaceId, stand: Stand, standing: Standing): Spot {
  return { place, layer: stand.layer, box: placed(boxOf(stand), standing), hit: placed(stand.hit ?? boxOf(stand), standing) };
}

/** The place between two marks, as wide as the gap. */
const BETWEEN: Stand = { x: 0, y: 8, size: 90, layer: near, hit: [-46, -96, 46, 12] };

export function layoutOf(world: World): Layout {
  const { marks: ids, person: who, flip } = world;
  const pair = ids.length === 2 && !who;
  const scale = who ? FLANKS.scale : pair ? PAIR.scale : 1;
  const person: Standing | null = who && { id: 'me', x: 0, scale: ids.length > 0 ? FLANKS.person : 1, mirrored: flip };
  const away = (id: MarkId) => (who ? PERSON.half * FLANKS.person + FLANKS.gap + SHAPES[id].half * scale : (PAIR.gap / 2) + SHAPES[id].half * scale);
  // In company whatever hides behind a mark peeks out on the outer side, where nobody takes it for the middle.
  const marks = ids.map((id, i): Standing => ({ id, x: ids.length === 1 ? 0 : (i === 0 ? -1 : 1) * away(id), scale, mirrored: ids.length === 1 ? flip : i === 0 }));

  const spots = placesOf(world).map((place): Spot => {
    const { at, mark, other } = placeOf(place);
    if (at === 'between') return spotOf(place, BETWEEN, { id: 'me', x: 0, scale: 1, mirrored: false });
    if (mark === undefined) {
      if (at !== 'left' && at !== 'right') return spotOf(place, PERSON.spots[at as 'front' | 'behind'], person!);
      // Their left is at the left of the picture when we see their back.
      return spotOf(place, PERSON.spots.beside, { ...person!, mirrored: (who!.seen === 'back') === (at === 'left') });
    }
    const id = ids[mark];
    const own = marks[mark];
    const stand = SHAPES[id].spots[at]!;
    // Under a tree one could also be between it and the next thing, so that place is on the outer side here. Behind the trunk is the other one.
    const isTurned = other || (id === 'tree' && pair && (at === 'under' || at === 'behind'));
    return spotOf(place, stand, isTurned ? { ...own, mirrored: !own.mirrored } : own);
  });

  const bodies = [...marks.map((mark) => bodyOf(mark)), ...(person ? [bodyOf(person)] : [])];
  const all = [...bodies, ...spots.map(({ box }) => box)];
  // The middle of the world is the middle of the picture.
  const reach = Math.max(...all.map(({ x, width }) => Math.max(-x, x + width))) + EDGE;
  const top = Math.min(...all.map(({ y }) => y)) - EDGE;
  const bottom = Math.max(FLOOR - EDGE, ...all.map(({ y, height }) => y + height)) + EDGE;
  return { view: rect(-reach, top, reach, bottom), marks, person, spots };
}

/** Everything that can be seen of it. */
export function bodyOf(standing: Standing): Rect {
  const { half, height } = standing.id === 'me' ? PERSON : SHAPES[standing.id];
  return placed([-half, -height, half, 0], standing);
}

/** What hides something behind it, for the tests: a thing is "behind" when about half of it can be seen. */
export const solidOf = (standing: Standing): Rect => placed(standing.id === 'me' ? PERSON.solid : SHAPES[standing.id].solid, standing);

export const spotAt = (layout: Layout, place: PlaceId): Spot => layout.spots.find((spot) => spot.place === place)!;
