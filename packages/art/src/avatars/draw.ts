import { draw, ellipse, mix, RAMPS, rampOf, type Art, type Ramp } from '../kit.ts';
import { CHARACTERS, SHOULDERS, type Character, type Wears } from './characters.ts';
import type { AvatarAccessory, AvatarId } from './index.ts';
import { cast, form, stamp, within } from './shapes.ts';
import { crown, explorer, glasses, headphones, helmet, scarf, SHELL, wizard } from './wear.ts';

export interface AvatarLook {
  /** One of `AVATAR_IDS`. An unknown one gives the fox. */
  id: string;
  /** Colour behind the face. */
  color: string;
  /** One of `AVATAR_ACCESSORIES`, or nothing. */
  accessory?: string | null;
}

/** The disc behind the character. */
const DISC = { x: 256, y: 270, r: 238 };
/** Where the middle between the eyes lies. */
const FACE = { x: 256, y: 262 };

interface Place {
  y?: number;
  s?: number;
}
const move = ({ y = 0, s = 1 }: Place, x = 0) => `translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}`;

/** How a thing sits on a head. */
interface Fit extends Place {
  /** Moves and scales the whole character, to make room for tall things. */
  pose?: Place;
  /** Top of the headband. */
  top?: number;
  /** Distance between the eyes. */
  gap?: number;
  /** Where the face looks out of the helmet. */
  face?: Place;
  /** Where the horn comes out of the hat, seen from the middle between the eyes. */
  horn?: Place;
}

/** All heads share their measures, so these fit almost everybody. */
const USUAL: Record<AvatarAccessory, Fit> = {
  'hat-explorer': { y: -114, pose: { y: 20, s: 0.94 } },
  'hat-crown': { y: -114, pose: { y: 6 } },
  'hat-wizard': { y: -114, pose: { y: 36, s: 0.9 } },
  'hat-astronaut': { pose: { y: 14, s: 0.92 }, face: { y: 2, s: 0.88 } },
  'headphones-star': { top: -166 },
  'glasses-round': { gap: 150 },
  'scarf-rainbow': { y: 142, pose: { y: -18, s: 0.95 } },
};

/** What a few heads need instead. */
const SPECIAL: Partial<Record<AvatarId, Partial<Record<AvatarAccessory, Fit>>>> = {
  rabbit: { 'hat-astronaut': { pose: { y: 26, s: 0.88 } } },
  owl: {
    'hat-explorer': { y: -104, s: 1.02 },
    'hat-crown': { y: -104, s: 1.02 },
    'hat-wizard': { y: -104, s: 1.02 },
    'headphones-star': { top: -150 },
  },
  frog: {
    // Wide hats rest on the eyes, the crown fits between them.
    'hat-explorer': { y: -147, s: 0.94, pose: { y: 34, s: 0.9 } },
    'hat-crown': { y: -92, s: 0.66 },
    'hat-wizard': { y: -143, s: 0.94, pose: { y: 52, s: 0.83 } },
    'hat-astronaut': { face: { y: 0, s: 0.79 } },
    'headphones-star': { y: 24, s: 1.08, top: -160 },
    'glasses-round': { y: -72, gap: 176 },
  },
  lion: {
    'hat-explorer': { y: -124, s: 1.14, pose: { y: 32, s: 0.88 } },
    'hat-crown': { y: -124, s: 1.12, pose: { y: 16, s: 0.95 } },
    'hat-wizard': { y: -124, s: 1.14, pose: { y: 50, s: 0.83 } },
    'headphones-star': { s: 1.08, top: -166 },
    'scarf-rainbow': { y: 156, s: 1.1 },
  },
  unicorn: {
    'hat-explorer': { pose: { y: 26, s: 0.92 }, horn: { y: -92, s: 0.85 } },
    'hat-crown': { y: -102, pose: { y: 16, s: 0.95 }, horn: { y: -26 } },
    'hat-wizard': { horn: { y: -92, s: 0.85 } },
    'hat-astronaut': { pose: { y: 22, s: 0.9 }, horn: { y: -96, s: 0.8 } },
  },
  octopus: { 'headphones-star': { top: -180 } },
};

const NAMES = Object.keys(USUAL) as AvatarAccessory[];
const IDS = Object.keys(CHARACTERS) as AvatarId[];

/** The portrait of a player: a face in front of a coloured disc, 512 by 512. */
export function avatarSvg({ id, color, accessory = null }: AvatarLook): string {
  const who = IDS.find((key) => key === id) ?? 'fox';
  const wears: Wears = NAMES.find((key) => key === accessory) ?? null;
  const paint = familyOf(color);
  const fit: Fit = wears ? { ...USUAL[wears], ...SPECIAL[who]?.[wears] } : {};
  // Every look has a short name of its own, because the name is part of every id in the drawing.
  const family = Object.values(RAMPS).indexOf(paint);
  const name = ['av', IDS.indexOf(who).toString(36), family < 0 ? color.replace(/\W/g, '') : family.toString(36), wears ? NAMES.indexOf(wears) : ''].join('');
  return draw(name, (a) => {
    const { x, y, r } = DISC;
    const character = CHARACTERS[who](wears);
    const bust = move({ ...fit.pose, y: FACE.y + (fit.pose?.y ?? 0) }, FACE.x);
    disc(a, paint, alike(paint.base, character.skin));
    within(a, ellipse(x, y, r, r), () => a.group(bust, () => halo(a, character, wears, fit, mix(paint.light, '#FFFFFF', 0.45))));
    // Below its middle the disc cuts the character off. Above, ears and hats may leave it.
    a.clip(`M${x - r} ${y}A${r} ${r} 0 0 0 ${x + r} ${y}V-9H${x - r}Z`, () => a.group(bust, () => (wears === 'hat-astronaut' ? astronaut(a, character, fit) : dressed(a, character, wears, fit))));
  });
}

/** The character with the thing it wears, from the back to the front. */
function dressed(a: Art, character: Character, wears: Wears, fit: Fit) {
  const { skull, dusk, horn } = character;
  const at = (content: () => void) => a.group(move(fit), content);
  /** The shadow of a thing on the head below it. */
  const shade = (shape: string[], dy: number, opacity: number) =>
    within(a, skull, () => at(() => a.group('', () => shape.forEach((d) => stamp(a, d, `fill="${dusk}"`, 6, dy)), opacity)));
  /** A horn does not mind hats. */
  const hornAt = () => horn && a.group(move(fit.horn ?? {}), () => horn(a));

  if (wears === 'headphones-star') at(() => headphones.band(a, fit.top ?? 0));
  character.arms?.(a);
  character.body(a);
  // A mane goes over the neck, so there the scarf goes over the mane.
  const long = skull !== character.shape[0];
  if (wears === 'scarf-rainbow' && !long) at(() => scarf.draw(a, (shade) => a.group(move({ y: -(fit.y ?? 0) }), () => cast(a, skull, shade, { opacity: 0.6 }))));
  character.back?.(a);
  character.head(a);
  if (wears === 'glasses-round') {
    // The arms of the glasses end where the head turns away.
    within(a, skull, () => at(() => glasses.arms(a, fit.gap ?? 0)));
    at(() => glasses.draw(a, fit.gap ?? 0));
  }
  character.nose?.(a);
  character.front?.(a);
  if (wears === 'hat-explorer' || wears === 'hat-wizard') {
    const thing = wears === 'hat-explorer' ? explorer : wizard;
    shade(thing.shape.slice(0, 1), 16, 0.4);
    at(() => thing.draw(a));
    if (horn) a.dot(0, (fit.horn?.y ?? 0) - 92, 28, 11, wears === 'hat-explorer' ? '#94683B' : '#2B2280');
  }
  if (wears === 'hat-crown') {
    shade(crown.shape, 12, 0.35);
    at(() => crown.back(a));
    hornAt();
    at(() => crown.draw(a));
  } else hornAt();
  if (wears === 'headphones-star') at(() => headphones.cups(a));
  if (wears === 'scarf-rainbow' && long) at(() => scarf.draw(a));
}

/** The character in a space suit. */
function astronaut(a: Art, character: Character, fit: Fit) {
  const { horn } = character;
  character.arms?.(a);
  form(a, SHOULDERS, SHELL, 12, () => a.line('M-118 262C-122 236 -134 210 -154 190M118 262C122 236 134 210 154 190', RAMPS.orange.base, 13));
  character.outside?.draw(a);
  helmet.draw(a, () =>
    a.group(move(fit.face ?? {}), () => {
      character.back?.(a);
      character.head(a);
      character.nose?.(a);
    }),
  );
  if (horn) a.group(move(fit.horn ?? {}), () => horn(a));
}

/** The colours to choose from are the family colours, whose shades are picked by hand. */
const familyOf = (color: string): Ramp => Object.values(RAMPS).find((r) => r.base.toLowerCase() === color.toLowerCase()) ?? rampOf(color);

/** Whether two colours are close to each other, such as a frog and a green disc. */
const alike = (one: string, other: string) => [1, 3, 5].reduce((sum, i) => sum + (parseInt(one.slice(i, i + 2), 16) - parseInt(other.slice(i, i + 2), 16)) ** 2, 0) < 85 ** 2;

/** `bright` puts more light in the middle, for a character of the same colour as the disc. */
function disc(a: Art, paint: Ramp, bright: boolean) {
  const { x, y, r } = DISC;
  a.ball(x, y, r, r, paint, { gloss: false, shade: 0.03 });
  const glow = bright ? mix(paint.light, '#FFFFFF', 0.5) : paint.light;
  a.dot(x, y - 6, r * 0.96, r * 0.96, a.radial(bright ? [[0, glow, 0.9], [0.72, glow, 0.8], [1, glow, 0]] : [[0, glow, 0.75], [0.6, glow, 0.4], [1, glow, 0]]));
}

/** A soft light around the character, so that an orange fox still reads on orange. */
function halo(a: Art, character: Character, wears: Wears, fit: Fit, glow: string) {
  const worn = {
    'hat-explorer': () => explorer.shape,
    'hat-crown': () => crown.shape,
    'hat-wizard': () => wizard.shape,
    'hat-astronaut': () => helmet.shape,
    'headphones-star': () => headphones.shape(fit.top ?? 0),
    'glasses-round': () => [],
    'scarf-rainbow': () => scarf.shape,
  }[wears ?? 'glasses-round']();
  const shape = wears === 'hat-astronaut' ? [SHOULDERS, ...(character.armShape ?? []), ...(character.outside?.shape ?? [])] : character.shape;
  const id = a.def(() => '');
  a.raw(`<g fill="none" stroke="${glow}" stroke-linejoin="round"><g stroke-width="30" opacity=".28"><g id="${id}">`);
  for (const d of shape) stamp(a, d, '');
  if (worn.length > 0) a.group(move(fit), () => worn.forEach((d) => stamp(a, d, '')));
  a.raw(`</g></g><use href="#${id}" stroke-width="12" opacity=".8"/></g>`);
}
