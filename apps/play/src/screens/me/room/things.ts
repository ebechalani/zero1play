// What every present is inside the room: how large it is, where it belongs, what can stand on it,
// and what happens when somebody touches it. All measures of a drawing are those of its canvas,
// 512 by 512. The room itself measures 1600 by 900.
import type { Reward } from '@zero1/core';

/** Things without a place of their own may hang on the wall as well as stand on the floor. */
export type Kind = 'floor' | 'wall' | 'rug' | 'free';

/** A small thing that happens on a touch. */
export type Act = 'glow' | 'stretch' | 'hop' | 'roll' | 'sway' | 'swing' | 'squash' | 'wobble' | 'launch' | 'wave';
/** What flies up from a thing while it moves. */
export type Puff = 'hearts' | 'notes' | 'bubbles' | 'stars';

/** Something flat where small things can stand. */
export interface Top {
  left: number;
  right: number;
  y: number;
}

export interface Thing {
  kind: Kind;
  /** How wide the whole canvas is in the room. */
  width: number;
  /** What one sees of the canvas: left, top, right, bottom. */
  box: readonly [number, number, number, number];
  /** Where it touches the floor, from the left to the right. Its shadow lies there. */
  foot?: readonly [number, number];
  tops?: readonly Top[];
  /** Where the child sits down. */
  seat?: readonly [number, number];
  /** It fits on a table or a window sill. */
  small?: boolean;
  act: Act;
  puff?: Puff;
  /** A picture of the library whose recorded sound belongs to it. */
  sound?: string;
  /** Where its lamp shines, and how far. */
  light?: readonly [number, number, number];
  /** It is never quite still. */
  alive?: 'breathes' | 'whirs';
}

/** The point of the canvas that lies on the spot in the room: the feet, the middle of a rug, the nail in the wall. */
export const ANCHORS: Record<Kind, readonly [number, number]> = { floor: [256, 484], free: [256, 484], wall: [256, 256], rug: [256, 362] };

const THINGS: Record<string, Thing> = {
  rug: { kind: 'rug', width: 560, box: [18, 238, 494, 486], act: 'squash' },
  bed: { kind: 'floor', width: 470, box: [24, 158, 490, 484], foot: [24, 484], tops: [{ left: 130, right: 405, y: 326 }], seat: [285, 330], act: 'squash' },
  desk: { kind: 'floor', width: 400, box: [24, 60, 488, 484], foot: [48, 452], tops: [{ left: 215, right: 365, y: 250 }], act: 'glow', light: [185, 150, 150] },
  'table-games': { kind: 'floor', width: 340, box: [24, 80, 488, 484], foot: [40, 472], act: 'wobble', puff: 'stars' },
  bookshelf: { kind: 'floor', width: 420, box: [80, 20, 432, 484], foot: [81, 430], tops: [{ left: 200, right: 312, y: 26 }], act: 'wobble' },
  sofa: { kind: 'floor', width: 450, box: [20, 184, 492, 484], foot: [25, 486], tops: [{ left: 105, right: 407, y: 354 }], seat: [256, 356], act: 'squash' },
  beanbag: { kind: 'floor', width: 260, box: [34, 62, 478, 484], foot: [46, 465], tops: [{ left: 150, right: 362, y: 338 }], seat: [256, 344], act: 'squash' },
  swing: { kind: 'floor', width: 430, box: [24, 38, 488, 484], foot: [25, 486], tops: [{ left: 180, right: 332, y: 382 }], seat: [256, 384], act: 'swing' },
  'tent-play': { kind: 'floor', width: 450, box: [36, 16, 476, 484], foot: [36, 474], seat: [262, 480], act: 'glow', light: [256, 380, 190] },
  'lamp-moon': { kind: 'floor', width: 240, box: [78, 34, 426, 486], foot: [160, 352], small: true, act: 'glow', light: [230, 210, 300] },

  'plant-cactus': { kind: 'floor', width: 170, box: [82, 28, 422, 484], foot: [148, 363], small: true, act: 'sway' },
  'plant-sunflower': { kind: 'floor', width: 250, box: [126, 28, 386, 484], foot: [170, 341], small: true, act: 'sway' },
  'plant-monstera': { kind: 'floor', width: 310, box: [48, 28, 468, 484], foot: [149, 363], small: true, act: 'sway' },
  'tree-bonsai': { kind: 'floor', width: 200, box: [38, 38, 484, 484], foot: [99, 411], small: true, act: 'sway' },

  'pet-cat': { kind: 'floor', width: 190, box: [8, 66, 504, 484], foot: [14, 497], small: true, act: 'stretch', puff: 'hearts', alive: 'breathes' },
  'pet-dog': { kind: 'floor', width: 200, box: [26, 38, 482, 484], foot: [26, 436], small: true, act: 'hop', puff: 'hearts', alive: 'breathes' },
  'pet-turtle': { kind: 'floor', width: 180, box: [16, 100, 494, 484], foot: [90, 417], small: true, act: 'roll', puff: 'hearts', alive: 'breathes' },
  'pet-robot-dog': { kind: 'floor', width: 190, box: [28, 62, 496, 484], foot: [156, 455], small: true, act: 'hop', puff: 'hearts', sound: 'robot', alive: 'whirs' },
  'pet-parrot': { kind: 'floor', width: 240, box: [58, 4, 470, 484], foot: [152, 375], small: true, act: 'swing', puff: 'hearts', alive: 'breathes' },
  'pet-fish-bowl': { kind: 'floor', width: 150, box: [34, 44, 478, 482], foot: [120, 391], small: true, act: 'wobble', puff: 'bubbles', alive: 'whirs' },

  'deco-lights': { kind: 'wall', width: 460, box: [6, 82, 506, 424], act: 'glow', light: [256, 230, 270] },
  'deco-bunting': { kind: 'wall', width: 460, box: [4, 58, 508, 462], act: 'swing' },
  'deco-painting': { kind: 'wall', width: 230, box: [28, 22, 484, 452], act: 'swing' },
  'deco-clock': { kind: 'wall', width: 210, box: [38, 6, 472, 482], act: 'swing', sound: 'clock' },
  'deco-globe': { kind: 'floor', width: 200, box: [46, 8, 466, 484], foot: [80, 432], small: true, act: 'wobble' },
  'deco-telescope': { kind: 'floor', width: 280, box: [52, 42, 490, 486], foot: [107, 428], small: true, act: 'wobble', puff: 'stars' },
  'deco-rocket': { kind: 'floor', width: 220, box: [80, 20, 432, 484], foot: [84, 427], small: true, act: 'launch', puff: 'stars' },
  'deco-music-box': { kind: 'floor', width: 160, box: [32, 52, 494, 484], foot: [62, 449], small: true, act: 'wobble', puff: 'notes' },

  'invention-gear-lamp': { kind: 'floor', width: 210, box: [70, 20, 490, 484], foot: [73, 425], small: true, act: 'glow', light: [296, 150, 280] },
  'invention-bubble-machine': { kind: 'floor', width: 230, box: [44, 14, 480, 484], foot: [92, 325], small: true, act: 'wobble', puff: 'bubbles', alive: 'whirs' },
  'invention-weather-station': { kind: 'floor', width: 250, box: [50, 22, 472, 484], foot: [132, 379], small: true, act: 'sway', sound: 'rain' },
  'invention-robot-arm': { kind: 'floor', width: 230, box: [40, 26, 502, 484], foot: [40, 317], small: true, act: 'wave', sound: 'robot', alive: 'whirs' },
};

/** What an administrator adds with a picture of their own. */
const BY_TYPE: Partial<Record<Reward['type'], Omit<Thing, 'box' | 'foot'>>> = {
  furniture: { kind: 'floor', width: 340, act: 'squash' },
  plant: { kind: 'floor', width: 230, small: true, act: 'sway' },
  pet: { kind: 'floor', width: 190, small: true, act: 'hop', puff: 'hearts', alive: 'breathes' },
  decoration: { kind: 'free', width: 230, small: true, act: 'wobble' },
  invention: { kind: 'floor', width: 220, small: true, act: 'wobble', alive: 'whirs' },
};

/** The kinds of presents that live in the room, in the order of the drawer. */
export const ROOM_TYPES = ['furniture', 'plant', 'pet', 'decoration', 'invention'] as const satisfies Reward['type'][];

const cache = new WeakMap<Reward, Thing | null>();
/** What a present is in the room. Null for everything that does not stand in rooms, such as badges. */
export function thingOf(reward: Reward): Thing | null {
  let thing = cache.get(reward);
  if (thing === undefined) {
    thing = describe(reward);
    cache.set(reward, thing);
  }
  return thing;
}

/** The longest side of a painting with its frame, and the width of the frame. In the measures of the canvas. */
const PAINTING = { side: 480, frame: 26 };
/** Something that the child has painted itself hangs on the wall like the painting from the drawer, but in its own shape. */
export function hangAsPainting(reward: Reward, picture: { width: number; height: number }) {
  const { side, frame } = PAINTING;
  const unit = (side - 2 * frame) / Math.max(picture.width, picture.height);
  const [w, h] = [picture.width * unit + 2 * frame, picture.height * unit + 2 * frame];
  cache.set(reward, { kind: 'wall', width: 270, box: [256 - w / 2, 256 - h / 2, 256 + w / 2, 256 + h / 2], act: 'swing' });
}
/** How wide its frame is, in parts of the whole width. */
export const frameOf = ({ box: [left, , right] }: Thing) => PAINTING.frame / (right - left);

function describe({ type, art, image }: Reward): Thing | null {
  const usual = BY_TYPE[type];
  if (!usual) return null;
  const drawn = !image && art ? THINGS[art] : undefined;
  if (drawn) return drawn;
  // An uploaded picture is fitted into the canvas and stands on the same line as the drawings.
  const { width = 1, height = 1 } = image ?? {};
  const longest = Math.max(width, height);
  const [w, h] = [(460 * width) / longest, (460 * height) / longest];
  const [x, y] = ANCHORS[usual.kind];
  return { ...usual, box: [x - w / 2, y - h, x + w / 2, y], foot: [x - w * 0.42, x + w * 0.42] };
}
